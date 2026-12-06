import { Modal } from './Modal';
import { Icon } from './Icon';
import { VideoPreview } from './VideoPreview';
import { PlayMark } from './PlayMark';
import { texts } from './texts';

/** Заглушка видеоплеера — в боевой версии здесь будет <video> с техникой выполнения. */
export function VideoModal({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <Modal title={title} onClose={onClose}>
      <VideoPreview>
        <PlayMark aria-hidden="true">
          <Icon name="play" size="l" />
        </PlayMark>
      </VideoPreview>
      <p className="small muted">{texts.zdesBudetVideoSTekhnikoyVypolneniya}</p>
      <button type="button" className="btn ghost" onClick={onClose}>{texts.zakryt}</button>
    </Modal>
  );
}
