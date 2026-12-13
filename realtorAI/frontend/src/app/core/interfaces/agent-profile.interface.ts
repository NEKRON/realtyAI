export interface AgentProfileInterface {
  readonly fullName: string;
  readonly phone: string;
  readonly email: string;
  readonly city: string;
  readonly includeInPosts: boolean;
}

export const DEFAULT_AGENT_PROFILE: AgentProfileInterface = {
  fullName: 'Agent',
  phone: '',
  email: '',
  city: 'Miami & South Florida',
  includeInPosts: true
};
