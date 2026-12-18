import PageHeader from
  '../../components/ui/PageHeader';

import ImageUpload from './ImageUpload';

export default function MediaUploadPage() {
  return (
    <>
      <PageHeader
        title="Media upload"
        description="Securely upload images to cloud storage."
      />

      <ImageUpload />
    </>
  );
}
