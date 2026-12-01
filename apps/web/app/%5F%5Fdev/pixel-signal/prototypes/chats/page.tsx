import {
  PixelSignalPrototypeChrome,
  PrototypeChats,
} from '../../../../../components/pixel-signal/prototypes';

export default function PrototypeChatsPage() {
  return (
    <div className="h-[100dvh] flex flex-col overflow-hidden bg-[#070B16]">
      <PixelSignalPrototypeChrome active="chats" title="Prototype 05 · Chats & Conversation" />
      <PrototypeChats />
    </div>
  );
}
