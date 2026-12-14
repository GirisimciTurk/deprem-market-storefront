/**
 * Satış açık mı? Kapalıyken (varsayılan) hiçbir ürün sepete eklenmez: kartta ve
 * ürün sayfasında stok durumundan bağımsız olarak "Gelince haber ver" çıkar.
 * Ödeme yöntemi ve gerçek satıcılar gelene kadar alıcı talebini toplamak için.
 *
 * Açmak için derlemede NEXT_PUBLIC_SATIS_ACIK=1 verin (değer derlemeye gömülür,
 * değişince vitrin yeniden derlenmeli).
 */
export const SATIS_ACIK = process.env.NEXT_PUBLIC_SATIS_ACIK === "1"
