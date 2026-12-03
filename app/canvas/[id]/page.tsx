import ConnectedCanvas from '@/连接器/connected-canvas';
import PortableCanvasEditor from '../../../画布tab/canvas-editor';

// The complete implementation lives in /画布tab. This route intentionally
// remains a tiny adapter so the canvas module can be copied to another project.
export default function CanvasDetailPage() {
  return <ConnectedCanvas Editor={PortableCanvasEditor} />;
}
