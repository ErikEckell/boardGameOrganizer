import type { components } from '../../api/schema';

export type GroupSummary = components['schemas']['GroupSummary'];
export type GroupDetails = components['schemas']['GroupDetails'];
export type GroupMember = components['schemas']['GroupMemberSummary'];
export type GroupInvite = components['schemas']['GroupInvite'];
export type GroupInvitePreview = components['schemas']['GroupInvitePreview'];
export type GroupGame = components['schemas']['GroupGame'];
export type GroupGamePage = components['schemas']['GroupGamePage'];
export type SharedGameList = 'collection' | 'wishlist';
