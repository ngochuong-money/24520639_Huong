import Dialog from "../../components/ui/Dialog";
import Button from "../../components/ui/Button";

import type {
  ConsentRequest,
} from "./webmcp.consent";

interface Props {
  request: ConsentRequest;

  onDecision: (
    approved: boolean,
  ) => void;
}

export default function ConsentDialog({
  request,
  onDecision,
}: Props) {
  return (
    <Dialog
      open
      title={request.title}
      description={request.description}
      onClose={() => onDecision(false)}
    >
      <div
        style={{
          whiteSpace: "pre-wrap",
          overflowWrap: "anywhere",
          maxHeight: "40vh",
          overflowY: "auto",
        }}
      >
        {request.content}
      </div>

      <p>
        Review the proposed content before approving.
        This action saves a draft only.
      </p>

      <Button
        variant="secondary"
        onClick={() => onDecision(false)}
      >
        Deny
      </Button>

      <Button
        onClick={() => onDecision(true)}
      >
        Approve and save draft
      </Button>
    </Dialog>
  );
}
