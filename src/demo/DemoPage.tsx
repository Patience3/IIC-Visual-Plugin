import { useEffect, useRef, useState } from 'react'
import { courtyardImage, ornamentImage, participationImage } from './art'
import './demo.css'

function BareImage({
  src,
  alt,
  decorative = false,
  width,
  height,
}: {
  src: string
  alt?: string
  decorative?: boolean
  width: number
  height: number
}) {
  const frameRef = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const frame = frameRef.current
    if (!frame) return
    const image = document.createElement('img')
    image.src = src
    image.width = width
    image.height = height
    if (decorative) {
      image.alt = ''
      image.setAttribute('role', 'presentation')
    } else if (alt) {
      image.alt = alt
    }
    frame.replaceChildren(image)
    return () => frame.replaceChildren()
  }, [alt, decorative, height, src, width])
  return <span ref={frameRef} className={decorative ? 'frame ornament' : 'frame'} />
}

export function DemoPage() {
  const [sent, setSent] = useState(false)
  return (
    <article className="page">
      <header>
        <p className="eyebrow">Company A · Visual access design lab</p>
        <p className="course">ICS 525 · Intelligent and Inclusive Classroom</p>
      </header>
      <main id="lecture">
        <h1>One classroom, many ways to read</h1>
        <p>
          Ashesi’s inclusive classroom is one room, not a separate room for each kind of student. This page is a
          sample lecture. The Access button on this page is Company A’s visual toolset: page size, contrast, a text
          lens, image descriptions, focus, and read aloud.
        </p>
        <p>
          The same controls are useful whether or not someone has a diagnosed disability. A student in a bright lab
          may want high contrast. A student with low vision may want a larger page and a lens. A lecturer needs to
          know which pictures still have no description.
        </p>
        <BareImage src={ornamentImage} decorative width={120} height={24} />
        <h2>What the browser can change</h2>
        <p>
          Text size, colours, focus outlines and spoken reading can be added from the browser. They change how this
          page is presented on this device. They do not change the lecture stored on the server, and they do not ask
          anyone to disclose a diagnosis.
        </p>
        <figure>
          <BareImage
            src={courtyardImage}
            width={640}
            height={360}
            alt="Three students crossing a green courtyard between low lecture buildings under a pale blue sky."
          />
          <figcaption>Figure 1. The shared courtyard between lectures.</figcaption>
        </figure>
        <h2>What the author still has to provide</h2>
        <p>
          A plugin cannot recover meaning that was never written down. The next figure has a caption, but the image
          itself has no alternative text. The numbers live only in the picture.
        </p>
        <figure>
          <BareImage src={participationImage} width={640} height={360} />
          <figcaption>Figure 2. Participation across three weeks.</figcaption>
        </figure>
        <p>
          Turn on Image descriptions. The first figure is marked as described. The second is marked as missing, with
          a note for the lecturer. The small rule above is marked decorative, so it is not announced.
        </p>
        <h2>Try it from the keyboard</h2>
        <ul>
          <li>Press Tab to move through the page. Shift plus Tab moves back.</li>
          <li>Press Alt plus Shift plus A to open the access tools.</li>
          <li>Press Escape to close the panel. Your place on the page stays put.</li>
          <li>Select any sentence, then choose Read aloud to hear only that selection.</li>
        </ul>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            setSent(true)
          }}
        >
          <label htmlFor="reflection">What will you change in your next lecture slide?</label>
          <textarea id="reflection" name="reflection" />
          <button type="submit">Save reflection on this page</button>
          {sent ? (
            <p className="confirmation" role="status">
              Saved in this tab only. It is not uploaded.
            </p>
          ) : null}
        </form>
      </main>
      <footer>
        <p>
          Demonstration page for Company A. Not an Ashesi system. Preferences stay in this browser. Hearing captions
          and simplified reading are Company B’s module, in the same shared toolbar.
        </p>
      </footer>
    </article>
  )
}
