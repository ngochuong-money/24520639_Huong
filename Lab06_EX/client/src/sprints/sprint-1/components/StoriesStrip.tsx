import type {
  StoryProps,
  StoriesStripProps,
} from "../types/story.types";

import styles from "../styles/SocialFeed.module.css";

function StoryCard({ story }: StoryProps) {
  return (
    <article
      className={styles.story}
      data-color={story.color}
    >
      <span className={styles.storyCategory}>
        {story.category === "player"
          ? "PLAYER DOSSIER"
          : "COMMUNITY"}
      </span>

      <div>
        <h3>{story.title}</h3>

        <p>{story.description}</p>
      </div>
    </article>
  );
}

export default function StoriesStrip({
  stories,
}: StoriesStripProps) {
  return (
    <section
      className={styles.storiesSection}
      aria-label="Community incident stories"
    >
      <h2>Incident Stories</h2>

      <div className={styles.storiesStrip}>
        {stories.map((story) => (
          <StoryCard
            key={story._id}
            story={story}
          />
        ))}
      </div>
    </section>
  );
}
