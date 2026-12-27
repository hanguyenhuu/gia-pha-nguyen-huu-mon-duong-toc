// Lệnh 060 (27/12/2026): họ đã nhập dữ liệu thật vẫn thấy họ Mẫu lúc mở web
// hoặc khi Supabase lỗi/tạm dừng. Kiểm: đã nối Supabase thì app bắt đầu rỗng,
// màn chờ/lỗi che app khi chưa có dữ liệu; bảng trống (cài mới) vẫn nạp họ Mẫu;
// chạy không Supabase như cũ.
import { readFileSync } from 'node:fs';
import { canChoDuLieu } from '../src/features/tai-du-lieu/choDuLieu';

let failed = 0, passed = 0;
function check(name: string, cond: boolean) {
  if (cond) passed += 1; else { failed += 1; console.error(`KHÔNG ĐẠT: ${name}`); }
}
const tt = (o: Partial<{ isSupabaseConfigured: boolean; members: unknown[]; loading: boolean; realtimeStatus: string }>) =>
  canChoDuLieu({ isSupabaseConfigured: true, members: [], loading: false, realtimeStatus: 'connected', ...o });

check('đang tải, chưa có dữ liệu: che app', tt({ loading: true }));
check('tải lỗi, chưa có dữ liệu: che app', tt({ realtimeStatus: 'error' }));
check('đã có dữ liệu, đang tải lại: không che', !tt({ members: [1], loading: true }));
check('đã có dữ liệu, mất kết nối realtime: không che', !tt({ members: [1], realtimeStatus: 'error' }));
check('tải xong, có dữ liệu: không che', !tt({ members: [1] }));
check('chạy không Supabase: không che', !tt({ isSupabaseConfigured: false, loading: true }));
check('chạy không Supabase, lỗi: không che', !tt({ isSupabaseConfigured: false, realtimeStatus: 'error' }));

const store = readFileSync('src/hooks/useGenealogyStore.ts', 'utf8');
check('store: nối Supabase thì bắt đầu rỗng', store.includes('return isSupabaseConfigured ? [] : bundledMembers;'));
check('store: lỗi tải không còn hiện CSV gốc', !store.includes('Đang hiển thị dữ liệu CSV gốc'));
check('store: bảng trống (cài mới) vẫn nạp họ Mẫu', /setMembers\(bundledMembers\);\s*setSupabaseNeedsSeed\(true\)/.test(store));
check('store: chạy không Supabase vẫn đọc localStorage', store.includes('localStorage.getItem(LS_MEMBERS_KEY)'));

const app = readFileSync('src/App.tsx', 'utf8');
const iGate = app.indexOf('if (canChoDuLieu(store)) return <ManChoDuLieu');
check('App gọi màn chờ dữ liệu', iGate > 0);
check('App: màn chờ sau cổng mật khẩu', iGate > app.indexOf("if (store.role === 'guest')"));
check('App: màn chờ trước trang xác nhận', app.indexOf('if (confirmationRootId)') > iGate);

const man = readFileSync('src/features/tai-du-lieu/ManChoDuLieu.tsx', 'utf8');
check('màn lỗi có nút Thử lại', man.includes('Thử lại') && man.includes('window.location.reload()'));
check('màn lỗi nhắc Restore project Supabase tạm dừng', man.includes('Restore'));

console.log(`test-khong-hien-mau-060: ${passed} đạt, ${failed} không đạt`);
if (failed) process.exit(1);
