/**
 * lib/webcontainer.ts
 *
 * WebContainer 싱글톤 유틸리티.
 *
 * - WebContainer.boot()는 동일 origin에서 탭당 한 번만 호출할 수 있습니다.
 *   두 번 이상 호출 시 런타임 에러가 발생하므로 모듈 스코프 변수로 인스턴스를 캐싱합니다.
 *
 * - 브라우저 전용 API입니다.
 *   서버 사이드에서 import되더라도 안전하도록 typeof window 가드를 사용합니다.
 *
 * 사용법:
 *   const wc = await getWebContainer();
 */

import type { WebContainer } from "@webcontainer/api";

/** 모듈 스코프 싱글톤 캐시 */
let instance: WebContainer | null = null;
/** 동시 다발적 호출이 들어와도 boot가 한 번만 실행되도록 보장하는 Promise 캐시 */
let bootPromise: Promise<WebContainer> | null = null;
/**
 * WebContainer 내부 HTTP 서버가 준비된 URL.
 * CanvasClient가 언마운트·재마운트 되더라도 서버는 계속 살아 있으므로
 * URL을 모듈 스코프에서 보존해 재마운트 시 즉시 복원한다.
 */
let cachedServerUrl: string | null = null;

/**
 * WebContainer 인스턴스를 반환합니다.
 * 최초 호출 시 boot()를 실행하고, 이후 호출은 캐싱된 인스턴스를 즉시 반환합니다.
 *
 * @throws {Error} 브라우저 환경이 아닐 때
 * @throws {Error} Cross-Origin Isolation이 비활성화되어 있을 때
 */
export async function getWebContainer(): Promise<WebContainer> {
  if (typeof window === "undefined") {
    throw new Error(
      "[WebContainer] 브라우저 환경에서만 사용할 수 있습니다."
    );
  }

  if (!crossOriginIsolated) {
    throw new Error(
      "[WebContainer] Cross-Origin Isolation이 활성화되어 있지 않습니다. " +
        "next.config.ts의 COOP/COEP 헤더 설정을 확인하세요."
    );
  }

  // 이미 인스턴스가 존재하면 즉시 반환
  if (instance) return instance;

  // 동시 호출이 들어올 경우 동일한 boot Promise를 공유
  if (!bootPromise) {
    bootPromise = (async () => {
      const { WebContainer } = await import("@webcontainer/api");
      instance = await WebContainer.boot();
      return instance;
    })();
  }

  return bootPromise;
}

/** 서버 준비 URL을 저장한다 (CanvasClient의 server-ready 핸들러에서 호출). */
export function setServerUrl(url: string): void {
  cachedServerUrl = url;
}

/** 마지막으로 알려진 서버 URL을 반환한다. 아직 없으면 null. */
export function getServerUrl(): string | null {
  return cachedServerUrl;
}

/**
 * 캐싱된 인스턴스를 명시적으로 초기화합니다.
 * 테스트 또는 HMR 환경에서 사용합니다.
 */
export function resetWebContainer(): void {
  instance = null;
  bootPromise = null;
  cachedServerUrl = null;
}
