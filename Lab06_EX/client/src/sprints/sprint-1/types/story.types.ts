export interface Story {
  _id: string;
  title: string;
  description: string;
  category: "player" | "community";
  color: "blue" | "purple" | "green";
}

export interface StoryProps {
  story: Story;
}

export interface StoriesStripProps {
  stories: Story[];
}
