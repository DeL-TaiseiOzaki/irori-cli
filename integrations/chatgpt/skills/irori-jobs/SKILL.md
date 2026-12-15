---
name: irori-jobs
description: Submit a requested task or conversation conclusion to a granted vault in the running local irori desktop, then retrieve its native-agent result.
---

Use this skill when the person asks to work in irori. Follow their explicit instructions and the granted connection's scope.

1. Call `irori_info` to inspect the granted workspace, vault IDs and capabilities. Use the installed plugin's namespace prefix when the host adds one. If the desktop is unavailable or the connection is missing, explain that irori must be running and the person must create the `irori-chatgpt` connection in Settings → External tools on this computer.
2. Resolve the requested destination among the granted vaults. Ask only when the destination or task is materially ambiguous. Do not infer access to other vaults.
3. Create and retain one stable request key for this intent. Call `irori_jobs_start` with the granted vault ID, the complete task and that key. Retain its job ID. Acceptance means the job exists; it does not mean work has finished.
4. Use `irori_jobs_get` or `irori_jobs_wait` for status and the retained result. Report the job ID and outcome. When state is `awaiting_user`, tell the person to answer the permission or question in irori. Answering those prompts is outside this integration.
5. After a lost response, timeout or tool disconnect, do not automatically submit a mutation again or invent a new request key. Reconcile the existing job when its ID is known. If another submission is explicitly requested, preserve the original intent's key and input.
6. Use `irori_jobs_cancel` only when cancellation is requested. Cancellation is asynchronous. A cancelled tool call or wait timeout does not cancel the native job.

Keep connection tokens and descriptor contents out of chats and generated files. The integration reads the existing private connection on this computer. It does not provide a remote relay, offline delivery or automatic availability from a mobile or cloud thread.
