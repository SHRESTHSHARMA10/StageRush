import { Brand } from './Header'
import arijit from './art/arijit.webp'
import arijitSmall from './art/arijit-small.webp'
import diljit from './art/diljit.webp'
import diljitSmall from './art/diljit-small.webp'
import karan from './art/karan.webp'
import karanSmall from './art/karan-small.webp'
import live from './art/live.webp'
import liveSmall from './art/live-small.webp'

const photos = [
  {
    artist: 'Arijit Singh',
    src: arijit,
    small: arijitSmall,
    width: 957,
    focus: 'arijit',
    alt: 'Arijit Singh performing in Chandigarh in 2025',
    author: 'Monit2004',
    file: 'Arijit_Singh_performance_at_Chandigarh_2025.jpg',
    licence: 'CC BY 4.0',
    terms: 'licenses/by/4.0/',
  },
  {
    artist: 'Karan Aujla',
    src: karan,
    small: karanSmall,
    width: 1334,
    focus: 'karan',
    alt: 'Karan Aujla performing in Chandigarh',
    author: 'Geetandimachine',
    file: 'Karan_Aujla_Chandigarh.png',
    licence: 'CC BY-SA 4.0',
    terms: 'licenses/by-sa/4.0/',
  },
  {
    artist: 'Diljit Dosanjh',
    src: diljit,
    small: diljitSmall,
    width: 1280,
    focus: 'diljit',
    alt: 'Diljit Dosanjh at the 2017 IIFA Green Carpet',
    author: 'Laura Lee Dooley',
    file: 'Diljit_Dosanjh_-_IIFA_2017_Green_Carpet_(35586489253)_(cropped).jpg',
    licence: 'CC BY 2.0',
    terms: 'licenses/by/2.0/',
  },
]
const crowd = {
  src: live,
  small: liveSmall,
  width: 1440,
  focus: 'crowd',
  alt: 'Rock gig under floodlights',
  author: 'Paweł Bukowski',
  file: 'Rock_gig_under_floodlights_(Unsplash).jpg',
  licence: 'CC0 1.0',
  terms: 'publicdomain/zero/1.0/',
}
export const screenPhoto = live

export function ArtistPhoto({
  artist,
  className = '',
  card = false,
}: {
  artist: string
  className?: string
  card?: boolean
}) {
  const photo = photos.find((p) => p.artist === artist) ?? crowd
  const hero = className === 'heroArt'
  return (
    <img
      className={className}
      data-photo={photo.focus}
      src={photo.src}
      srcSet={photo.small + ' 600w, ' + photo.src + ' ' + photo.width + 'w'}
      sizes={
        hero
          ? '(max-width: 760px) 100vw, 62vw'
          : card
            ? '(max-width: 540px) 92vw, (max-width: 760px) 46vw, 30vw'
            : '(max-width: 760px) 92vw, 52vw'
      }
      alt={card ? '' : photo.alt}
      loading={card ? 'lazy' : 'eager'}
      fetchPriority={hero ? 'high' : 'auto'}
    />
  )
}

export function PhotoCredits() {
  return (
    <footer>
      <div className="wrap credits">
        <div className="footerBar">
          <Brand />
          <span>
            Designed &amp; Built by <b>Shresth Sharma</b>
          </span>
        </div>
        <details>
          <summary>About StageRush</summary>
          <p>
            StageRush is a concert booking simulator built by Shresth Sharma. Explore a virtual arena,
            compare sightlines and try a five-minute reservation. All bookings and payments are
            simulated.
          </p>
        </details>
        <details>
          <summary>Photo credits &amp; licences</summary>
          <p>
            Archive photographs from Wikimedia Commons. All dates, pairings and prices in this
            simulation are fictional. No endorsement is implied.
          </p>
          <ul>
            {[...photos, crowd].map((photo) => (
              <li key={photo.file}>
                <a href={'https://commons.wikimedia.org/wiki/File:' + photo.file}>{photo.alt}</a> ·{' '}
                {photo.author} ·{' '}
                <a href={'https://creativecommons.org/' + photo.terms}>{photo.licence}</a>
              </li>
            ))}
          </ul>
          <p>
            Resized and converted to WebP with responsive display crops. Each version retains the linked
            licence.
          </p>
        </details>
      </div>
    </footer>
  )
}
export function DemoNotice() {
  return <div className="demoNotice">DEMO EVENT — NOT AN OFFICIAL CONCERT OR TICKET OFFER.</div>
}
