import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
} from '@mui/material'

interface Props {
  name: string
  queryKey: string
  onDelete: () => Promise<void>
  onClose: () => void
}

export default function ConfirmDelete({ name, queryKey, onDelete, onClose }: Props) {
  const queryClient = useQueryClient()
  const mutation = useMutation({
    mutationFn: onDelete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [queryKey] })
      onClose()
    },
  })

  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Delete {name}?</DialogTitle>
      <DialogContent>
        {mutation.error ? (
          <Alert severity="error">{mutation.error.message}</Alert>
        ) : (
          <Typography>This can't be undone.</Typography>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          color="error"
          variant="contained"
          onClick={() => mutation.mutate()}
          disabled={mutation.isPending}
        >
          Delete
        </Button>
      </DialogActions>
    </Dialog>
  )
}
