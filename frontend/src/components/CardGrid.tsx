import { ReactNode } from 'react'
import { Box } from '@mui/material'

/** Card layout shared by the list pages, so every card is the same size. */
export default function CardGrid({ children }: { children: ReactNode }) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: {
          xs: 'minmax(0, 1fr)',
          md: 'repeat(2, minmax(0, 1fr))',
          lg: 'repeat(3, minmax(0, 1fr))',
        },
        gridAutoRows: '1fr', // all rows as tall as the tallest
        gap: 2,
        '& > .MuiCard-root': { display: 'flex', flexDirection: 'column', minHeight: 200 },
        '& > .MuiCard-root > .MuiCardContent-root': { flexGrow: 1 },
      }}
    >
      {children}
    </Box>
  )
}
