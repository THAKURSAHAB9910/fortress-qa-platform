import { describe, it, expect, vi } from 'vitest';
import { requireRole, requireWriteAccess } from '../../src/middleware/rbac.js';

describe('Role-Based Access Control (RBAC) Enforcement', () => {
  it('blocks unauthenticated requests with 401', async () => {
    const middleware = requireRole('org_admin');
    const replySend = vi.fn();
    const replyStatus = vi.fn().mockReturnValue({ send: replySend });

    const req: any = { user: undefined };
    const res: any = { status: replyStatus };

    await middleware(req, res);
    expect(replyStatus).toHaveBeenCalledWith(401);
  });

  it('allows super_admin regardless of specific role restrictions', async () => {
    const middleware = requireRole('org_admin');
    const replyStatus = vi.fn();

    const req: any = { user: { role: 'super_admin' } };
    const res: any = { status: replyStatus };

    await middleware(req, res);
    expect(replyStatus).not.toHaveBeenCalled();
  });

  it('blocks standard_user from org_admin restricted endpoints with 403', async () => {
    const middleware = requireRole('org_admin');
    const replySend = vi.fn();
    const replyStatus = vi.fn().mockReturnValue({ send: replySend });

    const req: any = { user: { role: 'standard_user' } };
    const res: any = { status: replyStatus };

    await middleware(req, res);
    expect(replyStatus).toHaveBeenCalledWith(403);
    expect(replySend).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'INSUFFICIENT_PERMISSIONS' })
    );
  });

  it('blocks read_only_user from write mutations with 403', async () => {
    const replySend = vi.fn();
    const replyStatus = vi.fn().mockReturnValue({ send: replySend });

    const req: any = { user: { role: 'read_only_user' } };
    const res: any = { status: replyStatus };

    await requireWriteAccess(req, res);
    expect(replyStatus).toHaveBeenCalledWith(403);
    expect(replySend).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'WRITE_PERMISSION_DENIED' })
    );
  });

  it('permits standard_user and org_admin write access', async () => {
    const replyStatus = vi.fn();
    const res: any = { status: replyStatus };

    await requireWriteAccess({ user: { role: 'standard_user' } } as any, res);
    expect(replyStatus).not.toHaveBeenCalled();

    await requireWriteAccess({ user: { role: 'org_admin' } } as any, res);
    expect(replyStatus).not.toHaveBeenCalled();
  });
});
