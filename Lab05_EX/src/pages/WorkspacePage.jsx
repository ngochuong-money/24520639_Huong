import { Files, Film, MessageSquare, ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router'
import styles from '../components/Workspace.module.css'

const pages = {
  evidence: {
    eyebrow: 'THE EVIDENCE ARCHIVE',
    title: 'Every perspective deserves context.',
    description:
      'A shared space for handcam clips, gameplay evidence, and informed discussion.',
    Icon: Files,
    panelTitle: 'The archive starts here',
    panelDescription:
      'Evidence cards and pagination will be connected in Exercise 0.2.',
    link: '/gallery',
    linkLabel: 'Explore the Lab 4 gallery',
    items: [
      ['01', 'Explore evidence', 'Review clips with their supporting context.'],
      ['02', 'Watch the details', 'Look closer through the vertical reel feed.'],
      ['03', 'Join the discussion', 'Bring your perspective into community rooms.'],
    ],
  },
  reels: {
    eyebrow: 'A CLOSER LOOK',
    title: 'Watch the moment. Understand the context.',
    description:
      'A focused viewing space for handcam recordings and gameplay clips.',
    Icon: Film,
    panelTitle: 'Your reel feed is taking shape',
    panelDescription:
      'Vertical playback and endorsements will be connected in Exercises 1.1 and 1.2.',
    link: '/deck',
    linkLabel: 'Explore the Lab 4 deck',
    items: [
      ['01', 'Vertical viewing', 'One clip at a time, with room to focus.'],
      ['02', 'Playback control', 'Pause, review, and move at your own pace.'],
      ['03', 'Support evidence', 'Endorse clips through a persistent counter.'],
    ],
  },
  chat: {
    eyebrow: 'COMMUNITY CONVERSATIONS',
    title: 'Make room for a better conversation.',
    description:
      'Discuss evidence and share perspectives in dedicated community rooms.',
    Icon: MessageSquare,
    panelTitle: 'A place for the conversation',
    panelDescription:
      'Sign-in and real-time messaging will be connected in Exercises 2.1 and 2.2.',
    link: '/',
    linkLabel: 'Return to evidence',
    items: [
      ['01', 'Sign in', 'A verified identity for your contributions.'],
      ['02', 'Choose a room', 'Keep each discussion in the right context.'],
      ['03', 'Stay connected', 'Receive new messages without refreshing.'],
    ],
  },
}

export default function WorkspacePage({ section = 'evidence' }) {
  const page = pages[section]
  const Icon = page.Icon

  return (
    <>
      <header className={styles.hero}>
        <p className={styles.eyebrow}>{page.eyebrow}</p>
        <h1>{page.title}</h1>
        <p className={styles.description}>{page.description}</p>
      </header>

      <section className={styles.featurePanel} aria-labelledby={`${section}-title`}>
        <span className={styles.panelIcon}>
          <Icon size={32} aria-hidden="true" />
        </span>
        <p className={styles.badge}>Workspace preview</p>
        <h2 id={`${section}-title`}>{page.panelTitle}</h2>
        <p>{page.panelDescription}</p>
        <Link to={page.link} className={styles.actionLink}>
          {page.linkLabel}
          <ArrowUpRight size={17} aria-hidden="true" />
        </Link>
      </section>

      <section className={styles.overview} aria-label="Workspace overview">
        <ol className={styles.cardGrid}>
          {page.items.map(([number, title, description]) => (
            <li key={number} className={styles.card}>
              <span className={styles.cardNumber}>{number}</span>
              <h2>{title}</h2>
              <p>{description}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  )
}
