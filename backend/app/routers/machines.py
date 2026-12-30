from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from pydantic import BaseModel, Field
from ..db import get_db
from .. import models

router = APIRouter(prefix="/api/machines", tags=["machines"])

class MachineCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    machine_type: str = "mill"
    machine_rate_per_hr: float = Field(ge=0)
    labor_rate_per_hr: float = Field(ge=0)
    description: str | None = None

class MachineResponse(BaseModel):
    id: int
    name: str
    machine_type: str
    machine_rate_per_hr: float
    labor_rate_per_hr: float
    description: str | None

    class Config:
        from_attributes = True

@router.get("", response_model=List[MachineResponse])
def list_machines(db: Session = Depends(get_db)):
    """Get all machines"""
    return db.query(models.Machine).all()

@router.post("", response_model=MachineResponse)
def create_machine(payload: MachineCreate, db: Session = Depends(get_db)):
    """Create a new machine"""
    machine = models.Machine(**payload.model_dump())
    db.add(machine)
    db.commit()
    db.refresh(machine)
    return machine

@router.get("/{machine_id}", response_model=MachineResponse)
def get_machine(machine_id: int, db: Session = Depends(get_db)):
    """Get a specific machine"""
    machine = db.get(models.Machine, machine_id)
    if not machine:
        raise HTTPException(status_code=404, detail="Machine not found")
    return machine

@router.put("/{machine_id}", response_model=MachineResponse)
def update_machine(machine_id: int, payload: MachineCreate, db: Session = Depends(get_db)):
    """Update a machine"""
    machine = db.get(models.Machine, machine_id)
    if not machine:
        raise HTTPException(status_code=404, detail="Machine not found")
    for field, value in payload.model_dump().items():
        setattr(machine, field, value)
    db.commit()
    db.refresh(machine)
    return machine

@router.delete("/{machine_id}", status_code=204)
def delete_machine(machine_id: int, db: Session = Depends(get_db)):
    """Delete a machine that no operation uses"""
    machine = db.get(models.Machine, machine_id)
    if not machine:
        raise HTTPException(status_code=404, detail="Machine not found")
    count = db.query(models.Operation).filter(models.Operation.machine_id == machine_id).count()
    if count:
        raise HTTPException(status_code=409, detail=f"Can't delete: {count} operation(s) still use this machine")
    db.delete(machine)
    db.commit()
