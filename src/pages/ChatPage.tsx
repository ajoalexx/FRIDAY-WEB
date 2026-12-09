import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowDown, X } from 'lucide-react';
import { ChatHeader } from '@/components/chat/ChatHeader';
import { ChatMessage } from '@/components/chat/ChatMessage';
import { WelcomeScreen } from '@/components/chat/WelcomeScreen';
import { MessageComposer } from '@/components/composer/MessageComposer';
import { Button } from '@/components/ui/button';
import { useAutoScroll } from '@/hooks/useAutoScroll';
import { useChatStore } from '@/stores/chatStore';
import { useSettingsStore } from '@/stores/settingsStore';

interface ChatPageProps {
  onOpenMobileSidebar: () => void;
}

export function ChatPage({ onOpenMobileSidebar }: ChatPageProps) {
  const conversations = useChatStore((s) => s.conversations);
  const activeConversationId = useChatStore((s) => s.activeConversationId);
  const messagesByConversation = useChatStore((s) => s.messagesByConversation);
  const isGenerating = useChatStore((s) => s.isGenerating);
  const streamingMessageId = useChatStore((s) => s.streamingMessageId);
  const generationPhase = useChatStore((s) => s.generationPhase);
  const generationError = useChatStore((s) => s.generationError);

  const sendMessage = useChatStore((s) => s.sendMessage);
  const stopGeneration = useChatStore((s) => s.stopGeneration);
  const regenerateResponse = useChatStore((s) => s.regenerateResponse);
  const editUserMessageAndResend = useChatStore((s) => s.editUserMessageAndResend);
  const setMessageFeedback = useChatStore((s) => s.setMessageFeedback);
  const clearGenerationError = useChatStore((s) => s.clearGenerationError);

  const chatDensity = useSettingsStore((s) => s.settings.chatDensity);
  const selectedModel = useSettingsStore((s) => s.selectedModel);

  const [draftText, setDraftText] = useState<string>('');

  const activeConversation = conversations.find((c) => c.id === activeConversationId);
  const messages = activeConversationId
    ? messagesByConversation[activeConversationId] ?? []
    : [];

  const lastMessageContent = messages[messages.length - 1]?.content ?? '';
  const { containerRef, isAtBottom, handleScroll, scrollToBottom } = useAutoScroll([
    activeConversationId,
    messages.length,
    lastMessageContent,
  ]);

  const handleSelectPrompt = (prompt: string) => {
    if (selectedModel && !isGenerating) {
      void sendMessage(prompt, []);
    } else {
      setDraftText(prompt);
    }
  };

  return (
    <div className="flex h-full min-w-0 flex-1 flex-col bg-background">
      <ChatHeader
        title={activeConversation?.title ?? 'FRIDAY'}
        onOpenMobileSidebar={onOpenMobileSidebar}
      />

      <div className="relative flex min-h-0 flex-1 flex-col">
        {messages.length === 0 ? (
          <div className="flex flex-1 flex-col overflow-y-auto">
            <WelcomeScreen onSelectPrompt={handleSelectPrompt} />
          </div>
        ) : (
          <div
            ref={containerRef}
            onScroll={handleScroll}
            className="flex-1 overflow-y-auto px-4 py-4"
          >
            <div className="mx-auto w-full max-w-3xl divide-y divide-border/30">
              {messages.map((msg) => (
                <ChatMessage
                  key={msg.id}
                  message={msg}
                  density={chatDensity}
                  isStreaming={isGenerating && streamingMessageId === msg.id}
                  generationPhase={generationPhase}
                  disableActions={isGenerating}
                  onCopy={(text) => void navigator.clipboard.writeText(text)}
                  onRegenerate={(msgId) => {
                    if (activeConversationId) {
                      void regenerateResponse(activeConversationId, msgId);
                    }
                  }}
                  onEditUserMessage={(msgId, newContent) => {
                    if (activeConversationId) {
                      void editUserMessageAndResend(
                        activeConversationId,
                        msgId,
                        newContent,
                      );
                    }
                  }}
                  onFeedback={(msgId, fb) => {
                    if (activeConversationId) {
                      void setMessageFeedback(activeConversationId, msgId, fb);
                    }
                  }}
                />
              ))}
            </div>
          </div>
        )}

        {messages.length > 0 && !isAtBottom && (
          <button
            type="button"
            onClick={() => scrollToBottom('smooth')}
            className="absolute bottom-3 left-1/2 -translate-x-1/2 inline-flex h-8 w-8 items-center justify-center rounded-full border border-border bg-surface text-foreground shadow-md transition-transform hover:scale-105 hover:bg-surface-hover"
            aria-label="Scroll to bottom"
            title="Scroll to bottom"
          >
            <ArrowDown className="h-4 w-4" />
          </button>
        )}
      </div>

      {generationError && (
        <div className="mx-auto w-full max-w-3xl px-4 pb-1">
          <div className="flex items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive">
            <div className="flex items-center gap-2 min-w-0">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span className="truncate">{generationError}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button asChild size="sm" variant="outline" className="h-7 text-xs">
                <Link to="/settings?tab=ollama">Ollama Settings</Link>
              </Button>
              <button
                type="button"
                onClick={clearGenerationError}
                className="rounded p-0.5 hover:bg-destructive/20"
                aria-label="Dismiss error"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      <MessageComposer
        onSend={sendMessage}
        onStop={stopGeneration}
        isGenerating={isGenerating}
        draftText={draftText}
        onDraftConsumed={() => setDraftText('')}
      />
    </div>
  );
}
