import {
  useEffect,
  useState,
} from 'react';

import type {
  PublicStory,
} from '@s3t/shared';

import {
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

import Card from '../../../components/ui/Card';

import Button from '../../../components/ui/Button';

import { EmptyState } from '../../../components/ui/Feedback';

import PublishedImage from './PublishedImage';

import styles from './SocialFeed.module.css';

interface StoriesCarouselProps {
  stories: PublicStory[];
  title?: string;
}

export default function StoriesCarousel({
  stories,
  title = 'Incident Stories',
}: StoriesCarouselProps) {
  const [selectedId, setSelectedId] =
    useState<string | null>(null);

  const [now, setNow] = useState(
    () => Date.now(),
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 30_000);

    return () => window.clearInterval(timer);
  }, []);

  const activeStories = stories.filter(
    (story) =>
      Date.parse(story.expiresAt) > now,
  );

  const index = Math.max(
    0,
    activeStories.findIndex(
      (story) => story.id === selectedId,
    ),
  );

  const story = activeStories[index];

  return (
    <section
      aria-label={title}
      aria-roledescription="carousel"
    >
      <Card>
        <h2>{title}</h2>

        {!story ? (
          <EmptyState
            title="No active Stories"
            description="Published Stories appear here for 24 hours."
          />
        ) : (
          <>
            <div className={styles.story}>
              <p>{story.author}</p>

              <PublishedImage
                key={story.mediaId}
                id={story.mediaId}
                alt="Submitted incident Story image"
              />

              {story.caption && (
                <p>{story.caption}</p>
              )}
            </div>

            <div className={styles.storyControls}>
              <Button
                variant="secondary"
                aria-label="Previous Story"
                disabled={index === 0}
                onClick={() => {
                  setSelectedId(
                    activeStories[index - 1]?.id ??
                    null,
                  );
                }}
              >
                <ChevronLeft aria-hidden="true"/>
              </Button>

              <span role="status">
                {index + 1} of {activeStories.length}
              </span>

              <Button
                variant="secondary"
                aria-label="Next Story"
                disabled={
                  index >= activeStories.length - 1
                }
                onClick={() => {
                  setSelectedId(
                    activeStories[index + 1]?.id ??
                    null,
                  );
                }}
              >
                <ChevronRight aria-hidden="true"/>
              </Button>
            </div>
          </>
        )}
      </Card>
    </section>
  );
}
