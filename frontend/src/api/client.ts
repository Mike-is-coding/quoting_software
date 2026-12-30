const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8000'

export interface Customer {
  id: number
  name: string
  email?: string
  phone?: string
}

export interface Material {
  id: number
  name: string
  cost_per_lb: number
  density_lb_in3: number
  description?: string
}

export interface Machine {
  id: number
  name: string
  machine_type: string
  machine_rate_per_hr: number
  labor_rate_per_hr: number
  description?: string
}

export interface Operation {
  id: number
  machine_id: number
  name: string
  sequence: number
  setup_time_hr: number
  cycle_time_hr: number
  allowance_pct: number
  operation_type: string
  tool_cost_per_part: number
  tool_change_time_min: number
  inspection_time_min: number
  consumables_cost_per_part: number
}

export interface Part {
  id: number
  part_number: string
  description?: string
  material_id: number
  customer_id: number | null
  stock_weight_lb: number
  scrap_factor: number
  programming_time_hr: number
  programming_rate_per_hr: number
  first_article_inspection_hr: number
  overhead_rate_pct: number
  operations: Operation[]
}

export type OperationInput = Omit<Operation, 'id'> & { id?: number }

export type PartInput = Omit<Part, 'id' | 'operations'> & { operations: OperationInput[] }

export interface QuoteBreakdown {
  material_unit: number
  machine_unit: number
  labor_unit: number
  other_unit: number
  unit_cost: number
  unit_price: number
  total_time_hr: number
}

export interface TimeBreakdown {
  setup_time_per_part: number
  cycle_time: number
  allowance_time: number
  tool_change_time: number
  inspection_time: number
  total_time_per_part: number
}

export interface MaterialCost {
  base: number
  scrap: number
  total: number
}

export interface CostBreakdownDetail {
  material: MaterialCost
  machine_cost: number
  labor_cost: number
  tooling_cost: number
  programming_cost: number
  inspection_cost: number
  consumables_cost: number
  overhead_cost: number
  subtotal_cost: number
  unit_cost: number
  margin_amount: number
  unit_price: number
}

export interface OperationTime {
  setup_per_part: number
  cycle: number
  allowance: number
  tool_change: number
  inspection: number
  total: number
}

export interface OperationCost {
  machine: number
  labor: number
  tooling: number
  consumables: number
  total: number
}

export interface OperationBreakdown {
  operation_name: string
  operation_type: string
  sequence: number
  time: OperationTime
  cost: OperationCost
}

export interface DetailedQuoteSummary {
  quantity: number
  unit_cost: number
  unit_price: number
  margin_pct: number
  extended_cost: number
  extended_price: number
  profit_amount: number
}

export interface PartInfo {
  part_number: string
  description: string
  material_name: string
}

export interface DetailedQuoteBreakdown {
  time_breakdown: TimeBreakdown
  cost_breakdown: CostBreakdownDetail
  operations: OperationBreakdown[]
  summary: DetailedQuoteSummary
  part_info: PartInfo
}

export interface QuoteItem {
  id: number
  part_id: number
  quantity: number
  margin_pct: number
  material_cost_unit: number
  machine_cost_unit: number
  labor_cost_unit: number
  tooling_cost_unit: number
  programming_cost_unit: number
  inspection_cost_unit: number
  consumables_cost_unit: number
  overhead_cost_unit: number
  unit_cost: number
  unit_price: number
}

export interface Quote {
  id: number
  customer_id: number
  quote_number?: string
  status: string
  notes?: string
  items: QuoteItem[]
}

async function fetchJSON<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  })

  if (!res.ok) {
    const text = await res.text()
    let message = text || `HTTP ${res.status}`
    try {
      const { detail } = JSON.parse(text)
      if (typeof detail === 'string') message = detail
      else if (Array.isArray(detail))
        message = detail.map((d) => `${d.loc.slice(1).join(' ')}: ${d.msg}`).join('; ')
    } catch {
      // not JSON, keep the raw text
    }
    throw new Error(message)
  }

  return res.status === 204 ? (undefined as T) : res.json()
}

export const api = {
  // Customers
  getCustomers: () => fetchJSON<Customer[]>('/api/customers'),
  updateCustomer: (id: number, data: Omit<Customer, 'id'>) =>
    fetchJSON<Customer>(`/api/customers/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteCustomer: (id: number) =>
    fetchJSON<void>(`/api/customers/${id}`, { method: 'DELETE' }),
  createCustomer: (data: Omit<Customer, 'id'>) =>
    fetchJSON<Customer>('/api/customers', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Materials
  getMaterials: () => fetchJSON<Material[]>('/api/materials'),
  createMaterial: (data: Omit<Material, 'id'>) =>
    fetchJSON<Material>('/api/materials', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateMaterial: (id: number, data: Omit<Material, 'id'>) =>
    fetchJSON<Material>(`/api/materials/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteMaterial: (id: number) =>
    fetchJSON<void>(`/api/materials/${id}`, { method: 'DELETE' }),

  // Machines
  getMachines: () => fetchJSON<Machine[]>('/api/machines'),
  createMachine: (data: Omit<Machine, 'id'>) =>
    fetchJSON<Machine>('/api/machines', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateMachine: (id: number, data: Omit<Machine, 'id'>) =>
    fetchJSON<Machine>(`/api/machines/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteMachine: (id: number) =>
    fetchJSON<void>(`/api/machines/${id}`, { method: 'DELETE' }),

  // Parts
  getParts: () => fetchJSON<Part[]>('/api/parts'),
  getPart: (id: number) => fetchJSON<Part>(`/api/parts/${id}`),
  createPart: (data: PartInput) =>
    fetchJSON<Part>('/api/parts', { method: 'POST', body: JSON.stringify(data) }),
  updatePart: (id: number, data: PartInput) =>
    fetchJSON<Part>(`/api/parts/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deletePart: (id: number) =>
    fetchJSON<void>(`/api/parts/${id}`, { method: 'DELETE' }),

  // Quotes
  calculateQuote: (data: { part_id: number; quantity: number; margin_pct: number }) =>
    fetchJSON<QuoteBreakdown>('/api/quotes/calculate', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  calculateDetailedQuote: (data: { part_id: number; quantity: number; margin_pct: number }) =>
    fetchJSON<DetailedQuoteBreakdown>('/api/quotes/calculate-detailed', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getQuotes: () => fetchJSON<Quote[]>('/api/quotes'),
  getQuote: (id: number) => fetchJSON<Quote>(`/api/quotes/${id}`),
  createQuote: (data: {
    customer_id: number
    notes?: string
    items: { part_id: number; quantity: number; margin_pct: number }[]
  }) =>
    fetchJSON<Quote>('/api/quotes', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
}
