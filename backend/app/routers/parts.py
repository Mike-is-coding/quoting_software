from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload
from typing import List
from pydantic import BaseModel, Field
from ..db import get_db
from .. import models

router = APIRouter(prefix="/api/parts", tags=["parts"])

class OperationCreate(BaseModel):
    machine_id: int
    name: str = Field(min_length=1, max_length=120)
    sequence: int = 10
    setup_time_hr: float = Field(0.5, ge=0)
    cycle_time_hr: float = Field(0.25, ge=0)
    allowance_pct: float = Field(0.10, ge=0)
    # Enhanced fields
    operation_type: str = "machining"
    tool_cost_per_part: float = Field(0.0, ge=0)
    tool_change_time_min: float = Field(0.0, ge=0)
    inspection_time_min: float = Field(0.0, ge=0)
    consumables_cost_per_part: float = Field(0.0, ge=0)

class OperationUpsert(OperationCreate):
    id: int | None = None  # None = new operation

class OperationResponse(BaseModel):
    id: int
    machine_id: int
    name: str
    sequence: int
    setup_time_hr: float
    cycle_time_hr: float
    allowance_pct: float
    operation_type: str
    tool_cost_per_part: float
    tool_change_time_min: float
    inspection_time_min: float
    consumables_cost_per_part: float

    class Config:
        from_attributes = True

class PartCreate(BaseModel):
    part_number: str
    description: str | None = None
    material_id: int
    customer_id: int | None = None
    stock_weight_lb: float = 1.0
    scrap_factor: float = 0.05
    # Enhanced fields
    programming_time_hr: float = 0.0
    programming_rate_per_hr: float = 75.0
    first_article_inspection_hr: float = 0.0
    overhead_rate_pct: float = 1.5
    operations: List[OperationCreate] = []

class PartUpdate(BaseModel):
    part_number: str | None = None
    description: str | None = None
    material_id: int | None = None
    customer_id: int | None = None
    stock_weight_lb: float | None = None
    scrap_factor: float | None = None
    programming_time_hr: float | None = None
    programming_rate_per_hr: float | None = None
    first_article_inspection_hr: float | None = None
    overhead_rate_pct: float | None = None
    # When provided, replaces the part's operation list
    operations: List[OperationUpsert] | None = None

class PartResponse(BaseModel):
    id: int
    part_number: str
    description: str | None
    material_id: int
    customer_id: int | None = None
    stock_weight_lb: float
    scrap_factor: float
    programming_time_hr: float
    programming_rate_per_hr: float
    first_article_inspection_hr: float
    overhead_rate_pct: float
    operations: List[OperationResponse] = []

    class Config:
        from_attributes = True

def check_references(db: Session, material_id: int | None, operations, customer_id: int | None = None):
    if customer_id is not None and not db.get(models.Customer, customer_id):
        raise HTTPException(status_code=400, detail="Customer not found")
    if material_id is not None and not db.get(models.Material, material_id):
        raise HTTPException(status_code=400, detail="Material not found")
    for op in operations or []:
        if not db.get(models.Machine, op.machine_id):
            raise HTTPException(status_code=400, detail=f"Machine not found for operation '{op.name}'")

@router.get("", response_model=List[PartResponse])
def list_parts(db: Session = Depends(get_db)):
    """Get all parts with operations"""
    return db.query(models.Part).options(joinedload(models.Part.operations)).all()

@router.post("", response_model=PartResponse)
def create_part(payload: PartCreate, db: Session = Depends(get_db)):
    """Create a new part with operations"""

    # Check if part number already exists
    existing = db.query(models.Part).filter(models.Part.part_number == payload.part_number).first()
    if existing:
        raise HTTPException(status_code=400, detail=f"Part number {payload.part_number} already exists")

    check_references(db, payload.material_id, payload.operations, payload.customer_id)

    # Create part
    part_data = payload.model_dump(exclude={"operations"})
    part = models.Part(**part_data)
    db.add(part)
    db.flush()

    # Create operations
    for op_data in payload.operations:
        operation = models.Operation(part_id=part.id, **op_data.model_dump())
        db.add(operation)

    db.commit()
    db.refresh(part)
    return part

@router.get("/{part_id}", response_model=PartResponse)
def get_part(part_id: int, db: Session = Depends(get_db)):
    """Get a specific part with operations"""
    part = db.query(models.Part).options(joinedload(models.Part.operations)).filter(models.Part.id == part_id).first()
    if not part:
        raise HTTPException(status_code=404, detail="Part not found")
    return part

@router.put("/{part_id}", response_model=PartResponse)
def update_part(part_id: int, payload: PartUpdate, db: Session = Depends(get_db)):
    """Update an existing part"""
    part = db.query(models.Part).filter(models.Part.id == part_id).first()
    if not part:
        raise HTTPException(status_code=404, detail="Part not found")

    # Update only provided fields
    update_data = payload.model_dump(exclude_unset=True, exclude={"operations"})

    number = update_data.get("part_number")
    if number and db.query(models.Part).filter(
        models.Part.part_number == number, models.Part.id != part_id
    ).first():
        raise HTTPException(status_code=400, detail=f"Part number {number} already exists")

    check_references(
        db, update_data.get("material_id"), payload.operations, update_data.get("customer_id")
    )

    for field, value in update_data.items():
        if value is None and field not in ("description", "customer_id"):
            continue
        setattr(part, field, value)

    # Sync operations in the same transaction: update, add, and remove
    if payload.operations is not None:
        existing = {op.id: op for op in part.operations}
        synced = []
        for op_data in payload.operations:
            data = op_data.model_dump(exclude={"id"})
            if op_data.id is None:
                synced.append(models.Operation(**data))
                continue
            operation = existing.get(op_data.id)
            if not operation:
                raise HTTPException(status_code=404, detail="Operation not found")
            for field, value in data.items():
                setattr(operation, field, value)
            synced.append(operation)
        part.operations = synced  # delete-orphan removes the rest

    db.commit()
    db.refresh(part)
    return part

@router.put("/{part_id}/operations/{operation_id}")
def update_operation(part_id: int, operation_id: int, payload: OperationCreate, db: Session = Depends(get_db)):
    """Update an existing operation"""
    operation = db.query(models.Operation).filter(
        models.Operation.id == operation_id,
        models.Operation.part_id == part_id
    ).first()

    if not operation:
        raise HTTPException(status_code=404, detail="Operation not found")

    # Update all fields
    update_data = payload.model_dump()
    for field, value in update_data.items():
        setattr(operation, field, value)

    db.commit()
    db.refresh(operation)
    return operation

@router.delete("/{part_id}", status_code=204)
def delete_part(part_id: int, db: Session = Depends(get_db)):
    """Delete a part that isn't on any saved quote"""
    part = db.get(models.Part, part_id)
    if not part:
        raise HTTPException(status_code=404, detail="Part not found")
    count = db.query(models.QuoteItem).filter(models.QuoteItem.part_id == part_id).count()
    if count:
        raise HTTPException(status_code=409, detail=f"Can't delete: this part is on {count} quote line(s)")
    db.delete(part)
    db.commit()
