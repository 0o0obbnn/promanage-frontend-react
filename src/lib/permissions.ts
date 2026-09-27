/**
 * 权限判定核心 —— 纵深防御三层(路由/菜单/操作)的共享判定点。
 * 集中 SUPER_ADMIN 旁路 + 显式 AND/OR 语义,消除各处散落的判断。
 *
 * 权限串为弱类型 string(后端角色权威规范化后,会升级为强类型 Permission 联合);
 * 当前以后端返回的 permission 字符串为准,前端不发明新串。
 */

/** 用户是否为 SUPER_ADMIN(旁路所有权限检查)。 */
export function isSuperAdmin(roleCodes: string[]): boolean {
  return roleCodes.includes('SUPER_ADMIN')
}

/** OR 逻辑:用户拥有任一所需权限即通过(不含旁路)。 */
export function hasAnyPermission(userPerms: string[], required: string[]): boolean {
  return required.some((p) => userPerms.includes(p))
}

/** AND 逻辑:用户须拥有全部所需权限(不含旁路)。 */
export function hasAllPermissions(userPerms: string[], required: string[]): boolean {
  return required.every((p) => userPerms.includes(p))
}

/**
 * 统一判定(含 SUPER_ADMIN 旁路)。
 * @param userPerms 用户权限串
 * @param required  所需权限串
 * @param any       true=OR(任一),false=AND(全部)
 * @param roleCodes 用户角色码(用于 SUPER_ADMIN 旁路)
 */
export function can(
  userPerms: string[],
  required: string[],
  any: boolean,
  roleCodes: string[]
): boolean {
  if (isSuperAdmin(roleCodes)) return true
  if (required.length === 0) return true
  return any ? hasAnyPermission(userPerms, required) : hasAllPermissions(userPerms, required)
}
