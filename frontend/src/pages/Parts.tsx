import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Box,
  Button,
  Card,
  CardContent,
  CardActions,
  Chip,
  Typography,
} from '@mui/material'
import { Add, Delete, Edit } from '@mui/icons-material'
import { Help } from '../components/fieldHelp'
import CardGrid from '../components/CardGrid'
import { api, Part } from '../api/client'
import PartEditor from '../components/PartEditor'
import ConfirmDelete from '../components/ConfirmDelete'
import SearchBar, { matchesSearch } from '../components/SearchBar'

export default function Parts() {
  const [selectedPart, setSelectedPart] = useState<Part | null>(null)
  const [editorOpen, setEditorOpen] = useState(false)
  const [deleting, setDeleting] = useState<Part | null>(null)

  const { data: parts = [], isLoading } = useQuery({
    queryKey: ['parts'],
    queryFn: api.getParts,
  })

  const { data: customers = [] } = useQuery({ queryKey: ['customers'], queryFn: api.getCustomers })
  const { data: materials = [] } = useQuery({ queryKey: ['materials'], queryFn: api.getMaterials })
  const [search, setSearch] = useState('')

  const customerName = (id: number | null) => customers.find((c) => c.id === id)?.name
  const visibleParts = parts.filter((part) =>
    matchesSearch(search, [
      part.part_number,
      part.description,
      customerName(part.customer_id),
      materials.find((m) => m.id === part.material_id)?.name,
    ]),
  )

  const handleEdit = (part: Part) => {
    setSelectedPart(part)
    setEditorOpen(true)
  }

  const handleAdd = () => {
    setSelectedPart(null)
    setEditorOpen(true)
  }

  const handleClose = () => {
    setEditorOpen(false)
    setSelectedPart(null)
  }

  if (isLoading) return <Typography>Loading...</Typography>

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">Parts</Typography>
        <Button variant="contained" startIcon={<Add />} onClick={handleAdd}>
          Add Part
        </Button>
      </Box>

      <SearchBar
        value={search}
        onChange={setSearch}
        placeholder="Search by part number, description, customer or material"
      />

      {visibleParts.length === 0 && (
        <Typography color="text.secondary">
          {parts.length ? 'No parts match your search.' : 'No parts yet.'}
        </Typography>
      )}

      <CardGrid>
        {visibleParts.map((part) => (
            <Card key={part.id}>
              <CardContent>
                <Typography variant="h6">{part.part_number}</Typography>
                {part.description && (
                  <Typography color="text.secondary" sx={{ mb: 1 }}>
                    {part.description}
                  </Typography>
                )}

                {part.customer_id && (
                  <Typography variant="body2">Customer: {customerName(part.customer_id)}</Typography>
                )}

                <Box sx={{ my: 2 }}>
                  <Help field="stock_weight_lb">
                    <Typography variant="body2" sx={{ mb: 0.5 }}>
                      Stock Weight: {part.stock_weight_lb} lb
                    </Typography>
                  </Help>
                  <Help field="scrap_factor">
                    <Typography variant="body2" sx={{ mb: 0.5 }}>
                      Scrap Factor: {(part.scrap_factor * 100).toFixed(0)}%
                    </Typography>
                  </Help>
                  <Help field="programming_time_hr">
                    <Typography variant="body2" sx={{ mb: 0.5 }}>
                      Programming: {part.programming_time_hr} hr @ ${part.programming_rate_per_hr}/hr
                    </Typography>
                  </Help>
                  <Help field="first_article_inspection_hr">
                    <Typography variant="body2" sx={{ mb: 0.5 }}>
                      FAI: {part.first_article_inspection_hr} hr
                    </Typography>
                  </Help>
                  <Help field="overhead_rate_pct">
                    <Typography variant="body2">
                      Overhead: {(part.overhead_rate_pct * 100).toFixed(0)}%
                    </Typography>
                  </Help>
                </Box>

                <Box sx={{ mt: 2 }}>
                  <Typography variant="subtitle2" sx={{ mb: 1 }}>
                    Operations ({part.operations.length}):
                  </Typography>
                  {part.operations.map((op) => (
                    <Chip
                      key={op.id}
                      label={`${op.sequence}: ${op.name}`}
                      size="small"
                      color={
                        op.operation_type === 'roughing'
                          ? 'warning'
                          : op.operation_type === 'finishing'
                          ? 'success'
                          : 'default'
                      }
                      sx={{ mr: 0.5, mb: 0.5 }}
                    />
                  ))}
                </Box>
              </CardContent>
              <CardActions>
                <Button
                  size="small"
                  startIcon={<Edit />}
                  onClick={() => handleEdit(part)}
                >
                  Edit
                </Button>
                <Button size="small" color="error" startIcon={<Delete />} onClick={() => setDeleting(part)}>
                  Delete
                </Button>
              </CardActions>
            </Card>
        ))}
      </CardGrid>

      {/* Mounted only while open, so the form always starts from the chosen part */}
      {editorOpen && <PartEditor part={selectedPart} onClose={handleClose} />}

      {deleting && (
        <ConfirmDelete
          name={deleting.part_number}
          onDelete={() => api.deletePart(deleting.id)}
          queryKey="parts"
          onClose={() => setDeleting(null)}
        />
      )}
    </Box>
  )
}
