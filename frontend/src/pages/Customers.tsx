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
import { api, Customer } from '../api/client'
import ConfirmDelete from '../components/ConfirmDelete'

const EMPTY = { name: '', email: '', phone: '' }

export default function Customers() {
  const [open, setOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [deleting, setDeleting] = useState<Customer | null>(null)
  const [formData, setFormData] = useState(EMPTY)
  const queryClient = useQueryClient()

  const { data: customers = [], isLoading } = useQuery({
    queryKey: ['customers'],
    queryFn: api.getCustomers,
  })

  const saveMutation = useMutation({
    mutationFn: (data: Omit<Customer, 'id'>) =>
      editingId === null ? api.createCustomer(data) : api.updateCustomer(editingId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] })
      setOpen(false)
    },
  })

  const openForm = (customer?: Customer) => {
    saveMutation.reset()
    setEditingId(customer?.id ?? null)
    setFormData(
      customer
        ? { name: customer.name, email: customer.email ?? '', phone: customer.phone ?? '' }
        : EMPTY,
    )
    setOpen(true)
  }

  const handleSubmit = () => {
    saveMutation.mutate(formData)
  }

  if (isLoading) return <Typography>Loading...</Typography>

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
        <Typography variant="h4">Customers</Typography>
        <Button variant="contained" startIcon={<Add />} onClick={() => openForm()}>
          Add Customer
        </Button>
      </Box>

      <Grid container spacing={2}>
        {customers.map((customer) => (
          <Grid item xs={12} md={6} lg={4} key={customer.id}>
            <Card>
              <CardContent>
                <Typography variant="h6">{customer.name}</Typography>
                {customer.email && <Typography color="text.secondary">{customer.email}</Typography>}
                {customer.phone && <Typography color="text.secondary">{customer.phone}</Typography>}
              </CardContent>
              <CardActions>
                <Button size="small" startIcon={<Edit />} onClick={() => openForm(customer)}>
                  Edit
                </Button>
                <Button size="small" color="error" startIcon={<Delete />} onClick={() => setDeleting(customer)}>
                  Delete
                </Button>
              </CardActions>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editingId === null ? 'Add customer' : 'Edit customer'}</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
            {saveMutation.error && <Alert severity="error">{saveMutation.error.message}</Alert>}
            <TextField
              label="Company Name"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
            <TextField
              label="Email"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />
            <TextField
              label="Phone"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleSubmit} variant="contained" disabled={!formData.name}>
            {editingId === null ? 'Create' : 'Save changes'}
          </Button>
        </DialogActions>
      </Dialog>

      {deleting && (
        <ConfirmDelete
          name={deleting.name}
          onDelete={() => api.deleteCustomer(deleting.id)}
          queryKey="customers"
          onClose={() => setDeleting(null)}
        />
      )}
    </Box>
  )
}
