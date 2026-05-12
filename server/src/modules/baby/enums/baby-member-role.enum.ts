/**
 * 宝宝家庭成员角色
 *
 * 来源：mermaid `邀请其他家人关联宝宝.mermaid` 中 Owner 与被邀请人区分；
 *      PRD「我的-宝宝档案」可管理多人协同记录。
 *
 * 权限粒度由 `BabyMember.permissions` JSONB 字段细化，
 * 这里只描述角色「身份」，避免与权限矩阵耦合。
 */
export enum BabyMemberRole {
  /** 拥有者：宝宝档案创建人，拥有全部权限，可邀请/移除成员 */
  OWNER = 'owner',
  /** 家人：父母、祖辈等共同主带育儿者，默认可记录、可查看 */
  FAMILY = 'family',
  /** 看护者：阿姨/月嫂等临时协作者，默认仅记录+查看，无邀请权限 */
  CAREGIVER = 'caregiver',
  /** 访客：只读，不可记录 */
  GUEST = 'guest',
}
