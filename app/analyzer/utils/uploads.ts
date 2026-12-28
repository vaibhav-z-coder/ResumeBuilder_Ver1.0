export type UploadTarget = "resume" | "job";

const maxCachedFiles = 10;

export class AnalyzerUploads {
  private active = new Map<UploadTarget, { fingerprint: string; controller: AbortController }>();
  private cache = new Map<string, string>();

  start(target: UploadTarget, fingerprint: string) {
    if (this.active.get(target)?.fingerprint === fingerprint) return null;

    this.cancel(target);
    const controller = new AbortController();
    this.active.set(target, { fingerprint, controller });
    return controller;
  }

  cancel(target: UploadTarget) {
    this.active.get(target)?.controller.abort();
    this.active.delete(target);
  }

  finish(target: UploadTarget, controller: AbortController) {
    if (this.active.get(target)?.controller !== controller) return false;
    this.active.delete(target);
    return true;
  }

  getCached(target: UploadTarget, fingerprint: string) {
    return this.cache.get(`${target}:${fingerprint}`);
  }

  remember(target: UploadTarget, fingerprint: string, text: string) {
    this.cache.set(`${target}:${fingerprint}`, text);
    if (this.cache.size > maxCachedFiles) {
      const oldest = this.cache.keys().next().value;
      if (oldest !== undefined) this.cache.delete(oldest);
    }
  }
}
