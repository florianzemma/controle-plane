import { Injectable } from "@nestjs/common";
import type { AgentSession, SessionRepository } from "@cockpit/shared";

@Injectable()
export class InMemorySessionRepository implements SessionRepository {
  private readonly store: Map<string, AgentSession> = new Map();

  async findAll(workspace_id: string): Promise<AgentSession[]> {
    return [...this.store.values()].filter((s) => s.workspace_id === workspace_id);
  }

  async findById(id: string): Promise<AgentSession | null> {
    return this.store.get(id) ?? null;
  }

  async findByName(session_name: string): Promise<AgentSession | null> {
    for (const s of this.store.values()) {
      if (s.session_name === session_name) return s;
    }
    return null;
  }

  async save(session: AgentSession): Promise<void> {
    this.store.set(session.id, session);
  }

  async update(id: string, patch: Partial<AgentSession>): Promise<void> {
    const existing = this.store.get(id);
    if (!existing) return;
    this.store.set(id, { ...existing, ...patch, updated_at: new Date().toISOString() });
  }
}
