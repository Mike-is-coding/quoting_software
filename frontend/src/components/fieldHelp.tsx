import { ReactElement } from 'react'
import { Tooltip } from '@mui/material'

// Keep these in step with backend/app/services/quoting_enhanced.py
export const FIELD_HELP: Record<string, string> = {
  part_number: 'Unique ID for this part.',
  description: 'Short note about what the part is.',
  material: 'Raw stock material. Its cost per lb sets the material cost.',
  customer: 'Customer this part belongs to (optional). Does not affect price.',
  stock_weight_lb: 'Weight of raw stock used for one part.',
  scrap_factor: 'Extra material added for waste, as a percent of stock cost.',
  programming_time_hr: 'One-time CAM/programming hours, split across the quoted quantity.',
  programming_rate_per_hr: 'Hourly rate for programming and first article inspection.',
  first_article_inspection_hr:
    'One-time hours to inspect the first part, split across the quoted quantity.',
  overhead_rate_pct:
    'Multiplier on machine and labor cost. 150% adds 50%; below 100% lowers the price.',
  name: 'Label for this step.',
  machine: 'Machine used. Its machine and labor rates apply to this operation.',
  sequence: 'Order the operations run in, lowest first.',
  operation_type: 'Kind of work. Used for labeling; does not change the price.',
  setup_time_hr: 'One-time setup hours, split across the quoted quantity.',
  cycle_time_hr: 'Run time for one part.',
  allowance_pct: 'Extra time added as a percent of cycle time, for delays and handling.',
  tool_change_time_min: 'Tool change minutes per part.',
  inspection_time_min: 'In-process inspection minutes per part.',
  tool_cost_per_part: 'Tool wear cost charged to each part.',
  consumables_cost_per_part: 'Coolant, abrasives and similar, per part.',
}

export function Help({ field, children }: { field: string; children: ReactElement }) {
  return (
    <Tooltip title={FIELD_HELP[field]} placement="top" arrow describeChild disableInteractive>
      {children}
    </Tooltip>
  )
}
