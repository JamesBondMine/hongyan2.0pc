import type { EntityIdPopup, EntityPopup } from "~/entities"
import type { EntityDictionary, IEntity } from "~/utils"

/**
 * 从 entity 所属状态状态映射对应字段到 entity 弹窗
 *
 * @param state entity 所属状态
 * @param field Entity ID 弹窗对应字段
 * @returns entity 弹窗
 */
export const mapEntityPopup = <T extends IEntity, S extends { entities: EntityDictionary<T> }>(
  state: S,
  field: keyof S,
): EntityPopup<T> | undefined => {
  const { [field]: dialog } = state

  if (dialog === undefined) {
    return
  }

  const { id, ...rest } = dialog as unknown as EntityIdPopup

  return { ...rest, entity: state.entities[id] }
}
