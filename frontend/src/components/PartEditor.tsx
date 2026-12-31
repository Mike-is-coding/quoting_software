import { useState } from 'react'
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  MenuItem,
  TextField,
  Typography,
} from '@mui/material'
import { Add, Delete, ExpandMore } from '@mui/icons-material'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Help } from './fieldHelp'
import { api, Operation, Part, PartInput } from '../api/client'

interface Props {
  part: Part | null // null = new part
  onClose: () => void
}

const OPERATION_TYPES = ['roughing', 'finishing', 'machining', 'deburr', 'inspection']

type Values = Record<string, string>

interface NumberSpec {
  key: string
  label: string
  initial: number // stored value used for new records
  percent?: boolean // shown as %, stored as a fraction
}

const PART_FIELDS: NumberSpec[] = [
  { key: 'stock_weight_lb', label: 'Stock weight (lb)', initial: 1 },
  { key: 'scrap_factor', label: 'Scrap factor (%)', initial: 0.05, percent: true },
  { key: 'programming_time_hr', label: 'Programming time (hours)', initial: 0 },
  { key: 'programming_rate_per_hr', label: 'Programming rate ($/hr)', initial: 75 },
  { key: 'first_article_inspection_hr', label: 'First article inspection (hours)', initial: 0 },
  { key: 'overhead_rate_pct', label: 'Overhead rate (%)', initial: 1.5, percent: true },
]

const OPERATION_FIELDS: NumberSpec[] = [
  { key: 'setup_time_hr', label: 'Setup time (hours)', initial: 0.5 },
  { key: 'cycle_time_hr', label: 'Cycle time (hours)', initial: 0.25 },
  { key: 'allowance_pct', label: 'Allowance (%)', initial: 0.1, percent: true },
  { key: 'tool_change_time_min', label: 'Tool change time (minutes)', initial: 0 },
  { key: 'inspection_time_min', label: 'Inspection time (minutes)', initial: 0 },
  { key: 'tool_cost_per_part', label: 'Tool cost per part ($)', initial: 0 },
  { key: 'consumables_cost_per_part', label: 'Consumables per part ($)', initial: 0 },
]

// Inputs are held as text so a field can be cleared and retyped
const toText = (specs: NumberSpec[], source?: object): Values =>
  Object.fromEntries(
    specs.map((f) => {
      const value = (source as Record<string, number> | undefined)?.[f.key] ?? f.initial
      return [f.key, String(f.percent ? +(value * 100).toFixed(6) : value)]
    }),
  )

const toNumbers = (specs: NumberSpec[], values: Values) =>
  Object.fromEntries(
    specs.map((f) => [f.key, Number(values[f.key]) / (f.percent ? 100 : 1)]),
  )

const isValid = (specs: NumberSpec[], values: Values) =>
  specs.every((f) => values[f.key].trim() !== '' && Number(values[f.key]) >= 0)

const newKey = () => Math.random().toString(36).slice(2)

const operationForm = (sequence: number, op?: Operation) => ({
  key: newKey(),
  id: op?.id,
  machine_id: op ? String(op.machine_id) : '',
  name: op?.name ?? '',
  sequence: String(op?.sequence ?? sequence),
  operation_type: op?.operation_type ?? 'machining',
  values: toText(OPERATION_FIELDS, op),
})

type OperationForm = ReturnType<typeof operationForm>

export default function PartEditor({ part, onClose }: Props) {
  const queryClient = useQueryClient()
  const { data: machines = [] } = useQuery({ queryKey: ['machines'], queryFn: api.getMachines })
  const { data: materials = [] } = useQuery({ queryKey: ['materials'], queryFn: api.getMaterials })

  const [partNumber, setPartNumber] = useState(part?.part_number ?? '')
  const [description, setDescription] = useState(part?.description ?? '')
  const { data: customers = [] } = useQuery({ queryKey: ['customers'], queryFn: api.getCustomers })
  const [customerId, setCustomerId] = useState(part?.customer_id ? String(part.customer_id) : '')
  const [materialId, setMaterialId] = useState(part ? String(part.material_id) : '')
  const [values, setValues] = useState(() => toText(PART_FIELDS, part ?? undefined))
  const [operations, setOperations] = useState<OperationForm[]>(() =>
    [...(part?.operations ?? [])]
      .sort((a, b) => a.sequence - b.sequence)
      .map((op) => operationForm(op.sequence, op)),
  )
  const [expanded, setExpanded] = useState<string | false>(operations[0]?.key ?? false)

  const saveMutation = useMutation({
    mutationFn: (data: PartInput) => (part ? api.updatePart(part.id, data) : api.createPart(data)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['parts'] })
      onClose()
    },
  })

  const canSave =
    partNumber.trim() !== '' &&
    materialId !== '' &&
    isValid(PART_FIELDS, values) &&
    operations.every(
      (op) =>
        op.name.trim() !== '' &&
        op.machine_id !== '' &&
        Number.isInteger(Number(op.sequence)) &&
        isValid(OPERATION_FIELDS, op.values),
    )

  const handleSave = () => {
    saveMutation.mutate({
      ...(toNumbers(PART_FIELDS, values) as Omit<
        PartInput,
        'part_number' | 'description' | 'material_id' | 'customer_id' | 'operations'
      >),
      part_number: partNumber.trim(),
      description,
      material_id: Number(materialId),
      customer_id: customerId ? Number(customerId) : null,
      operations: operations.map(({ key: _, values: opValues, ...op }) => ({
        ...(toNumbers(OPERATION_FIELDS, opValues) as Pick<
          Operation,
          | 'setup_time_hr'
          | 'cycle_time_hr'
          | 'allowance_pct'
          | 'tool_change_time_min'
          | 'inspection_time_min'
          | 'tool_cost_per_part'
          | 'consumables_cost_per_part'
        >),
        ...op,
        machine_id: Number(op.machine_id),
        sequence: Number(op.sequence),
      })),
    })
  }

  const updateOperation = (key: string, changes: Partial<OperationForm>) =>
    setOperations((prev) => prev.map((op) => (op.key === key ? { ...op, ...changes } : op)))

  const addOperation = () => {
    const next = Math.max(0, ...operations.map((op) => Number(op.sequence) || 0)) + 10
    const op = operationForm(next)
    setOperations((prev) => [...prev, op])
    setExpanded(op.key)
  }

  return (
    <Dialog open onClose={onClose} maxWidth="lg" fullWidth>
      <DialogTitle>{part ? `Edit part ${part.part_number}` : 'Add part'}</DialogTitle>

      <DialogContent dividers>
        <Grid container spacing={2}>
          <Grid item xs={12} md={4}>
            <Help field="part_number">
              <TextField label="Part number" required fullWidth value={partNumber}
                onChange={(e) => setPartNumber(e.target.value)} />
            </Help>
          </Grid>
          <Grid item xs={12} md={4}>
            <Help field="description">
              <TextField label="Description" fullWidth value={description}
                onChange={(e) => setDescription(e.target.value)} />
            </Help>
          </Grid>
          <Grid item xs={12} md={4}>
            <Help field="material">
              <TextField select label="Material" required fullWidth
                value={materials.length ? materialId : ''}
                onChange={(e) => setMaterialId(e.target.value)}>
                {materials.map((m) => (
                  <MenuItem key={m.id} value={String(m.id)}>{m.name}</MenuItem>
                ))}
              </TextField>
            </Help>
          </Grid>
          <Grid item xs={12} md={4}>
            <Help field="customer">
              <TextField select label="Customer" fullWidth
                value={customers.length ? customerId : ''}
                onChange={(e) => setCustomerId(e.target.value)}>
                <MenuItem value="">No customer</MenuItem>
                {customers.map((c) => (
                  <MenuItem key={c.id} value={String(c.id)}>{c.name}</MenuItem>
                ))}
              </TextField>
            </Help>
          </Grid>
          {PART_FIELDS.map((f) => (
            <Grid item xs={12} md={4} key={f.key}>
              <Help field={f.key}>
                <TextField label={f.label} type="number" fullWidth value={values[f.key]}
                  inputProps={{ min: 0, step: 'any' }}
                  onChange={(e) => setValues({ ...values, [f.key]: e.target.value })} />
              </Help>
            </Grid>
          ))}
        </Grid>

        <Divider sx={{ my: 3 }} />
        <Typography variant="h6" sx={{ mb: 2 }}>Operations</Typography>

        {operations.map((op) => (
          <Accordion key={op.key} expanded={expanded === op.key}
            onChange={(_, open) => setExpanded(open ? op.key : false)}>
            <AccordionSummary expandIcon={<ExpandMore />}>
              <Typography>{op.sequence} - {op.name || 'New operation'}</Typography>
            </AccordionSummary>
            <AccordionDetails>
              <Grid container spacing={2}>
                <Grid item xs={12} md={4}>
                  <Help field="name">
                    <TextField label="Operation name" required fullWidth value={op.name}
                      onChange={(e) => updateOperation(op.key, { name: e.target.value })} />
                  </Help>
                </Grid>
                <Grid item xs={12} md={4}>
                  <Help field="machine">
                    <TextField select label="Machine" required fullWidth
                      value={machines.length ? op.machine_id : ''}
                      onChange={(e) => updateOperation(op.key, { machine_id: e.target.value })}>
                      {machines.map((m) => (
                        <MenuItem key={m.id} value={String(m.id)}>{m.name}</MenuItem>
                      ))}
                    </TextField>
                  </Help>
                </Grid>
                <Grid item xs={6} md={2}>
                  <Help field="sequence">
                    <TextField label="Sequence" type="number" fullWidth value={op.sequence}
                      onChange={(e) => updateOperation(op.key, { sequence: e.target.value })} />
                  </Help>
                </Grid>
                <Grid item xs={6} md={2}>
                  <Help field="operation_type">
                    <TextField select label="Type" fullWidth value={op.operation_type}
                      onChange={(e) => updateOperation(op.key, { operation_type: e.target.value })}>
                      {[...new Set([...OPERATION_TYPES, op.operation_type])].map((type) => (
                        <MenuItem key={type} value={type}>{type}</MenuItem>
                      ))}
                    </TextField>
                  </Help>
                </Grid>
                {OPERATION_FIELDS.map((f) => (
                  <Grid item xs={12} md={3} key={f.key}>
                    <Help field={f.key}>
                      <TextField label={f.label} type="number" fullWidth value={op.values[f.key]}
                        inputProps={{ min: 0, step: 'any' }}
                        onChange={(e) =>
                          updateOperation(op.key, {
                            values: { ...op.values, [f.key]: e.target.value },
                          })
                        } />
                    </Help>
                  </Grid>
                ))}
                <Grid item xs={12}>
                  <Button color="error" startIcon={<Delete />}
                    onClick={() => setOperations((prev) => prev.filter((o) => o.key !== op.key))}>
                    Remove operation
                  </Button>
                </Grid>
              </Grid>
            </AccordionDetails>
          </Accordion>
        ))}

        <Button startIcon={<Add />} onClick={addOperation} sx={{ mt: 2 }}>
          Add operation
        </Button>
      </DialogContent>

      {saveMutation.error && <Alert severity="error">{saveMutation.error.message}</Alert>}
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" onClick={handleSave}
          disabled={!canSave || saveMutation.isPending}>
          {part ? 'Save changes' : 'Create part'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
