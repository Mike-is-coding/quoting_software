import { InputAdornment, TextField } from '@mui/material'
import { Search } from '@mui/icons-material'

interface Props {
  value: string
  onChange: (value: string) => void
  placeholder: string
}

export default function SearchBar({ value, onChange, placeholder }: Props) {
  return (
    <TextField
      type="search"
      fullWidth
      size="small"
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      inputProps={{ 'aria-label': placeholder }}
      InputProps={{
        startAdornment: (
          <InputAdornment position="start">
            <Search />
          </InputAdornment>
        ),
      }}
      sx={{ mb: 3 }}
    />
  )
}

/** True when every word of the query appears in one of the fields. */
export function matchesSearch(query: string, fields: (string | null | undefined)[]) {
  const text = fields.filter(Boolean).join(' ').toLowerCase()
  return query.toLowerCase().split(/\s+/).every((word) => text.includes(word))
}
