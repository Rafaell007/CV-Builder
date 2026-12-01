export interface ToastPlacementProps {
  placement: "top-right";
}

/**
 * Put it on a page whose toasts Figma draws somewhere else than the default bottom-right corner. It renders nothing
 * visible: ToastProvider.module.css moves the toast area while this marker is in the page, and back when it leaves.
 */
export function ToastPlacement({ placement }: ToastPlacementProps) {
  return <span hidden data-toast-placement={placement} />;
}
