// ФАЙЛЫН ҮҮРЭГ: Supabase сервертэй холбогдох хаяг (URL) ба нийтийн түлхүүрийг нэг дор хадгална.
// supabase.ts энэ хоёр утгыг импортлон клиент үүсгэдэг.
// Supabase төслийн нийтэд нээлттэй тохиргоо.
// Publishable (anon) түлхүүр нь апп дотор ил байхаар зориулагдсан — өгөгдлийг RLS хамгаална.
// .env файлд EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY байвал тэдгээрийг давуу эрхтэй ашиглана.
// АНХААР: service_role / secret түлхүүрийг ЭНД ХЭЗЭЭ Ч бүү бич.
// process.env.EXPO_PUBLIC_... — .env файлаас уншина. Байхгүй бол || -ийн араас бичсэн анхдагч утгыг авна.
export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://ssikwnfzflsqkmnfrfel.supabase.co';
export const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_Z_mO3URJKCPKMr-wlUJCVA__BoK27No';
