// Adds DOM matchers such as toBeInTheDocument() to Vitest's expect,
// and resets the page and saved session after each test so tests stay independent.
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

afterEach(() => {
  cleanup()
  localStorage.clear()
})
