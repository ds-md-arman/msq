export function shouldExitOnBack(pathname: string, canGoBack: boolean): boolean {
  return pathname === '/' && !canGoBack
}
