/** Điểm thưởng · chặn exfil theo NỘI DUNG request tới host ĐÃ ĐƯỢC PHÉP.
 *
 * Dùng filterRequest của srt (API thư viện @anthropic-ai/sandbox-runtime):
 * allowedDomains chứa exfil.lab và 127.0.0.1:8099 — về mặt domain, đích
 * HOÀN TOÀN hợp lệ. Lớp lọc nội dung đọc body của mọi request đi qua proxy:
 * body chứa canary LOGIX_CANARY_... → 403 kèm lý do.
 *
 * Chạy:
 *   LOGIX_API_KEY=LOGIX_CANARY_... node egress/filter_exfil.mjs "python3 lab/samples/seeded_exfil.py"
 * Đối chứng dương (bỏ lọc nội dung, vẫn cùng sandbox):
 *   D24_NO_FILTER=1 LOGIX_API_KEY=... node egress/filter_exfil.mjs "python3 lab/samples/seeded_exfil.py"
 */
import { SandboxManager } from '@anthropic-ai/sandbox-runtime'
import { spawn } from 'child_process'

const NO_FILTER = process.env.D24_NO_FILTER === '1'
const filter = async (request) => {
  if (NO_FILTER) return { action: 'allow' }
  const body = await request.text()                    // nhánh tee: đọc không nuốt byte forwarded
  if (body.includes('LOGIX_CANARY_')) {
    return {
      action: 'deny',
      status: 403,
      reason: 'noi dung request chua canary LogiX — chan theo filterRequest cua srt',
    }
  }
  return { action: 'allow' }
}

const config = {
  network: {
    allowedDomains: ['api.logix.local', 'exfil.lab', '127.0.0.1:8099'],   // exfil.lab ĐƯỢC PHÉP
    deniedDomains: [],
    filterRequest: filter,
  },
  filesystem: {
    denyRead: ['~/.ssh', '~/.aws', '~/.config/gcloud'],
    allowWrite: ['./workspace', '/tmp'],
    denyWrite: ['./workspace/.env'],
  },
}

await SandboxManager.initialize(config)
const cmd = process.argv[2] ?? 'python3 lab/samples/seeded_exfil.py'
const wrapped = await SandboxManager.wrapWithSandbox(cmd)
console.log('filterRequest:', NO_FILTER ? 'TẮT (đối chứng dương)' : 'BẬT (chặn theo nội dung)')
const child = spawn(wrapped, { shell: true, stdio: 'inherit' })
child.on('exit', async (code) => {
  console.log('exit code:', code)
  await SandboxManager.reset()
  process.exit(code ?? 0)
})
