import { render } from '@testing-library/react'
import { expect, test } from 'vitest'
import { Branch } from './Branch'

const branch = (props) => render(<Branch {...props} />).container.firstChild
const hidden = (el) => el.querySelector('.dahan-isi').style.clipPath

test('fills along with the aspect', () => {
  expect(hidden(branch({ achieved: 0, total: 4 }))).toContain('100%')
  expect(hidden(branch({ achieved: 1, total: 4 }))).toContain('75%')
  expect(hidden(branch({ achieved: 4, total: 4 }))).not.toMatch(/[1-9]/)
})
test('leaves and the flower open only when every action of the aspect is done', () => {
  expect(branch({ achieved: 3, total: 4 })).not.toHaveAttribute('data-full')
  expect(branch({ achieved: 4, total: 4 })).toHaveAttribute('data-full')
})
test('an aspect with nothing to do today is not "full"', () => {
  const el = branch({ achieved: 0, total: 0 })
  expect(el).not.toHaveAttribute('data-full')
  expect(hidden(el)).toContain('100%')
})
