export interface StorageProvider {
  getPublicUrl(key: string): string;
  putObject(key: string, body: ArrayBuffer | Uint8Array, contentType: string): Promise<void>;
  deleteObject(key: string): Promise<void>;
}

export class LocalStorageProvider implements StorageProvider {
  constructor(private readonly baseUrl = 'http://localhost:8787/assets') {}

  getPublicUrl(key: string): string {
    return `${this.baseUrl}/${key}`;
  }

  async putObject(key: string): Promise<void> {
    // Local stub for dev; real files can be written to ./uploads if needed
    void key;
  }

  async deleteObject(key: string): Promise<void> {
    void key;
  }
}

export class R2StorageProvider implements StorageProvider {
  constructor(
    private readonly bucket: R2Bucket,
    private readonly publicBaseUrl: string
  ) {}

  getPublicUrl(key: string): string {
    return `${this.publicBaseUrl.replace(/\/$/, '')}/${key}`;
  }

  async putObject(key: string, body: ArrayBuffer | Uint8Array, contentType: string): Promise<void> {
    await this.bucket.put(key, body, { httpMetadata: { contentType } });
  }

  async deleteObject(key: string): Promise<void> {
    await this.bucket.delete(key);
  }
}
