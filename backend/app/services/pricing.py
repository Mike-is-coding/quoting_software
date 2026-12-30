"""Single pricing path for previews, saved quotes and demo data."""

from .quoting_enhanced import DetailedQuoteBreakdown, calc_detailed_quote


def price_part(part, quantity: int, margin_pct: float) -> DetailedQuoteBreakdown:
    ops = [
        {
            "name": op.name,
            "sequence": op.sequence,
            "operation_type": op.operation_type,
            "setup_time_hr": op.setup_time_hr,
            "cycle_time_hr": op.cycle_time_hr,
            "allowance_pct": op.allowance_pct,
            "tool_change_time_min": op.tool_change_time_min,
            "inspection_time_min": op.inspection_time_min,
            "tool_cost_per_part": op.tool_cost_per_part,
            "consumables_cost_per_part": op.consumables_cost_per_part,
            "machine_rate_per_hr": op.machine.machine_rate_per_hr,
            "labor_rate_per_hr": op.machine.labor_rate_per_hr,
        }
        for op in sorted(part.operations, key=lambda o: o.sequence)
    ]
    return calc_detailed_quote(
        quantity=quantity,
        stock_weight_lb=part.stock_weight_lb,
        cost_per_lb=part.material.cost_per_lb,
        scrap_factor=part.scrap_factor,
        ops=ops,
        programming_time_hr=part.programming_time_hr,
        programming_rate_per_hr=part.programming_rate_per_hr,
        first_article_inspection_hr=part.first_article_inspection_hr,
        overhead_rate_pct=part.overhead_rate_pct,
        margin_pct=margin_pct,
    )


def quote_item_values(part, quantity: int, margin_pct: float) -> dict:
    """The stored cost columns of a QuoteItem."""
    b = price_part(part, quantity, margin_pct)
    cost, time = b.cost_breakdown, b.time_breakdown
    return {
        "material_cost_unit": cost.material_total,
        "machine_cost_unit": cost.machine_cost,
        "labor_cost_unit": cost.labor_cost,
        "tooling_cost_unit": cost.tooling_cost,
        "programming_cost_unit": cost.programming_cost,
        "inspection_cost_unit": cost.inspection_cost,
        "consumables_cost_unit": cost.consumables_cost,
        "overhead_cost_unit": cost.overhead_cost,
        "unit_cost": cost.unit_cost,
        "unit_price": cost.unit_price,
        "setup_time_per_part": time.setup_time_per_part,
        "cycle_time_per_part": time.cycle_time,
        "allowance_time_per_part": time.allowance_time,
        "total_time_per_part": time.total_time_per_part,
    }
