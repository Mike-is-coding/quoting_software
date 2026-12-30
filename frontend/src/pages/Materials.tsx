import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CardActions,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  TextField,
  Typography,
} from '@mui/material'
import { Add, Delete, Edit } from '@mui/icons-material'
import { api, Material } from '../api/client'
import ConfirmDelete from '../components/ConfirmDelete'

const EMPTY = { name: '', cost_per_lb: '', density_lb_in3: '0.283', description: '' }

export default function Materials() {
  const [open, setOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [deleting, setDeleting] = useState<Material | null>(null)
  const [formData, setFormData] = useState(EMPTY)
  const queryClient = useQueryClient()

  const { data: materials = [], isLoading } = useQuery({
    queryKey: ['materials'],
    queryFn: api.getMaterials,
  })

  const saveMutation = useMutation({
    mutationFn: (data: Omit<Material, 'id'>) =>
      editingId === null ? api.createMaterial(data) : api.updateMaterial(editingId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['materials'] })
      setOpen(false)
    },
  })

  const openForm = (item?: Material) => {
    saveMutation.reset()
    setEditingId(item?.id ?? null)
    setFormData(item ? {
      name: item.name,
      cost_per_lb: String(item.cost_per_lb),
      density_lb_in3: String(item.density_lb_in3),
      description: item.description ?? '',
    } : EMPTY)
    setOpen(true)
  }

  const handleSubmit = () => {
    saveMutation.mutate({
      name: formData.name,
      cost_per_lb: parseFloat(formData.cost_per_lb),
      density_lb_in3: parseFloat(formData.density_lb_in3),
      description: formData.description,
    })
  }

  if (isLoading) return <Typography>Loading...</Typography>

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
        <Typography variant="h4">Materials</Typography>
        <Button variant="contained" startIcon={<Add />} onClick={() => openForm()}>
          Add Material
        </Button>
      </Box>

      <Grid container spacing={2}>
        {materials.map((material) => (
          <Grid item xs={12} md={6} lg={4} key={material.id}>
            <Card>
              <CardContent>
                <Typography variant="h6">{material.name}</Typography>
                <Typography color="text.secondary">
                  ${material.cost_per_lb.toFixed(2)}/lb
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Density: {material.density_lb_in3.toFixed(4)} lb/in³
                </Typography>
                {material.description && (
                  <Typography variant="body2" sx={{ mt: 1 }}>
                    {material.description}
                  </Typography>
                )}
              </CardContent>
              <CardActions>
                <Button size="small" startIcon={<Edit />} onClick={() => openForm(material)}>
                  Edit
                </Button>
                <Button size="small" color="error" startIcon={<Delete />} onClick={() => setDeleting(material)}>
                  Delete
                </Button>
              </CardActions>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editingId === null ? 'Add material' : 'Edit material'}</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
            {saveMutation.error && <Alert severity="error">{saveMutation.error.message}</Alert>}
            <TextField
              label="Material Name"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
            <TextField
              label="Cost per Pound ($)"
              type="number"
              required
              value={formData.cost_per_lb}
              onChange={(e) => setFormData({ ...formData, cost_per_lb: e.target.value })}
            />
            <TextField
              label="Density (lb/in³)"
              type="number"
              required
              value={formData.density_lb_in3}
              onChange={(e) => setFormData({ ...formData, density_lb_in3: e.target.value })}
            />
            <TextField
              label="Description"
              multiline
              rows={2}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button
            onClick={handleSubmit}
            variant="contained"
            disabled={!formData.name || !formData.cost_per_lb}
          >
            {editingId === null ? 'Create' : 'Save changes'}
          </Button>
        </DialogActions>
      </Dialog>

      {deleting && (
        <ConfirmDelete
          name={deleting.name}
          onDelete={() => api.deleteMaterial(deleting.id)}
          queryKey="materials"
          onClose={() => setDeleting(null)}
        />
      )}
    </Box>
  )
}
