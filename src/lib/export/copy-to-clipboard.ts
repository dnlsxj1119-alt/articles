export interface CopyResult {
  success: boolean;
  message: string;
}

// document.execCommand는 표준에서 제외됐지만, Clipboard API를 쓸 수 없는
// 환경(비보안 컨텍스트, 구형 브라우저 등)을 위한 폴백으로 여전히 널리 동작한다.
function fallbackCopy(text: string): CopyResult {
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    textarea.style.left = "-9999px";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const successful = document.execCommand("copy");
    document.body.removeChild(textarea);

    return successful
      ? { success: true, message: "복사되었습니다." }
      : { success: false, message: "복사에 실패했습니다. 직접 선택해 복사해주세요." };
  } catch {
    return { success: false, message: "복사에 실패했습니다. 직접 선택해 복사해주세요." };
  }
}

export async function copyToClipboard(text: string): Promise<CopyResult> {
  if (!text || !text.trim()) {
    return { success: false, message: "복사할 내용이 없습니다." };
  }

  if (typeof navigator !== "undefined" && navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return { success: true, message: "복사되었습니다." };
    } catch {
      return fallbackCopy(text);
    }
  }

  return fallbackCopy(text);
}
