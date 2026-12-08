declare const wx: {
  cloud: {
    init(options: { env: string; traceUser?: boolean }): void
    callFunction(options: {
      name: string
      data?: Record<string, unknown>
      success?: (res: unknown) => void
      fail?: (err: unknown) => void
    }): void
    downloadFile(options: { fileID: string }): Promise<{ tempFilePath: string }>
    uploadFile(options: {
      cloudPath: string
      filePath: string
    }): Promise<{ fileID: string }>
  }
}
