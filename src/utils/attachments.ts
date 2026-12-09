import type { Attachment } from '@/types/chat';

const MAX_TEXT_FILE_BYTES = 1024 * 1024; // 1 MB text safety limit
const MAX_IMAGE_FILE_BYTES = 10 * 1024 * 1024; // 10 MB image limit

const TEXT_EXTENSIONS = new Set([
  'txt',
  'md',
  'markdown',
  'json',
  'csv',
  'tsv',
  'js',
  'jsx',
  'ts',
  'tsx',
  'py',
  'rb',
  'go',
  'rs',
  'java',
  'c',
  'cpp',
  'h',
  'hpp',
  'cs',
  'php',
  'sh',
  'bash',
  'ps1',
  'html',
  'htm',
  'css',
  'scss',
  'xml',
  'yaml',
  'yml',
  'toml',
  'ini',
  'env',
  'sql',
  'log',
]);

export function isImageFile(file: File): boolean {
  return file.type.startsWith('image/');
}

export function isSupportedTextFile(file: File): boolean {
  if (file.type.startsWith('text/')) return true;
  if (
    file.type === 'application/json' ||
    file.type === 'application/xml' ||
    file.type === 'application/javascript'
  ) {
    return true;
  }
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  return TEXT_EXTENSIONS.has(ext);
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error(`Failed to read image: ${file.name}`));
    reader.readAsDataURL(file);
  });
}

function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error(`Failed to read file: ${file.name}`));
    reader.readAsText(file);
  });
}

export async function processAttachmentFile(file: File): Promise<Attachment> {
  const id = crypto.randomUUID();

  if (isImageFile(file)) {
    if (file.size > MAX_IMAGE_FILE_BYTES) {
      throw new Error(`Image "${file.name}" exceeds the 10 MB limit.`);
    }
    const dataUrl = await readFileAsDataUrl(file);
    const commaIdx = dataUrl.indexOf(',');
    const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;

    return {
      id,
      name: file.name,
      type: 'image',
      mimeType: file.type || 'image/png',
      size: file.size,
      dataUrl,
      base64,
    };
  }

  if (!isSupportedTextFile(file)) {
    throw new Error(
      `Unsupported file format "${file.name}". Attach images or text/code documents (.txt, .md, .json, .csv, code files).`,
    );
  }

  if (file.size > MAX_TEXT_FILE_BYTES) {
    throw new Error(`Text file "${file.name}" exceeds the 1 MB limit.`);
  }

  const textContent = await readFileAsText(file);

  return {
    id,
    name: file.name,
    type: 'file',
    mimeType: file.type || 'text/plain',
    size: file.size,
    textContent,
  };
}

export function buildUserContentWithAttachments(
  text: string,
  attachments?: Attachment[],
): string {
  const fileAttachments = attachments?.filter((a) => a.type === 'file' && a.textContent) ?? [];
  if (fileAttachments.length === 0) return text;

  const formattedFiles = fileAttachments
    .map((file) => {
      const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
      return `<attached_file name="${file.name}">\n\`\`\`${ext}\n${file.textContent}\n\`\`\`\n</attached_file>`;
    })
    .join('\n\n');

  return text.trim() ? `${text.trim()}\n\n${formattedFiles}` : formattedFiles;
}
