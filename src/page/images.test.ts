import { describe, expect, it } from 'vitest'
import { classifyImage, imageAuthorNote, imageStatusLabel } from './images'

describe('classifyImage', () => {
  it('treats a missing alt attribute as something the author must fix', () => {
    expect(classifyImage({ alt: null, role: null })).toBe('missing')
  })

  it('treats an empty alt or a presentation role as decorative', () => {
    expect(classifyImage({ alt: '', role: null })).toBe('decorative')
    expect(classifyImage({ alt: 'A courtyard', role: 'presentation' })).toBe('decorative')
  })

  it('flags filenames and placeholders as weak descriptions', () => {
    expect(classifyImage({ alt: 'chart.png', role: null })).toBe('weak')
    expect(classifyImage({ alt: 'image 2', role: null })).toBe('weak')
  })

  it('accepts a real description', () => {
    expect(
      classifyImage({
        alt: 'Students crossing the courtyard between the lecture halls and the library.',
        role: null,
      }),
    ).toBe('described')
  })
})

describe('image copy', () => {
  it('does not pretend a missing description can be reconstructed', () => {
    const note = imageAuthorNote({
      index: 1,
      status: 'missing',
      alt: '',
      caption: 'Figure 2. Participation across three weeks.',
    })
    expect(note).toMatch(/cannot recover/i)
    expect(imageStatusLabel('missing')).toBe('No description')
  })
})
