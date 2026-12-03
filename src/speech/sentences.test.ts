import { describe, expect, it } from 'vitest'
import { splitSentences } from './sentences'

describe('splitSentences', () => {
  it('returns nothing for blank text', () => {
    expect(splitSentences('   ')).toEqual([])
  })

  it('keeps a passage with no closing punctuation as one sentence', () => {
    expect(splitSentences('Read this page')).toEqual(['Read this page'])
  })

  it('splits on sentence boundaries', () => {
    expect(splitSentences('The room is shared. The tools are optional. Start here.')).toEqual([
      'The room is shared.',
      'The tools are optional.',
      'Start here.',
    ])
  })
})
