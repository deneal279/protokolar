/** Kam server ukládá PDF (složku pdf/ uživatelé měnit nemohou). */
export const signedPdfPath = (orgId: string, protocolId: string, version: number) => `${orgId}/pdf/${protocolId}-v${version}.pdf`;
export const draftPdfPath = (orgId: string, protocolId: string) => `${orgId}/pdf/nahled-${protocolId}.pdf`;
