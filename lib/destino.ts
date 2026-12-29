/** Só aceita caminhos deste site. Recusa "//site" e "/\\site", que o navegador abre como outro endereço. */
export const destinoSeguro = (v: string | null | undefined) => (v && /^\/(?![\/\\])/.test(v) ? v : '/')
