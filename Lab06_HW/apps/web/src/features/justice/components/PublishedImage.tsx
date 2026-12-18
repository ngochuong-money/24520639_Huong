import {
  useEffect,
  useState,
} from 'react';

import Button from '../../../components/ui/Button';

import {
  getPublishedMedia,
} from '../feed.service';

import styles from './SocialFeed.module.css';

interface PublishedImageProps {
  id: string;
  alt: string;
}

export default function PublishedImage({
  id,
  alt,
}: PublishedImageProps) {
  const [url, setUrl] = useState<string | null>(null);

  const [error, setError] = useState(false);

  const [version, setVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    void getPublishedMedia(
      id,
      controller.signal,
    )
      .then((result) => {
        if (!controller.signal.aborted) {
          setUrl(result.viewUrl);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setError(true);
        }
      });

    return () => controller.abort();
  }, [id, version]);

  if (error) {
    return (
      <Button
        variant="secondary"
        onClick={() => {
          setError(false);
          setUrl(null);
          setVersion((current) => current + 1);
        }}
      >
        Reload image
      </Button>
    );
  }

  if (!url) {
    return (
      <p role="status">
        Loading image...
      </p>
    );
  }

  return (
    <img
      className={styles.mediaImage}
      src={url}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setError(true)}
    />
  );
}
