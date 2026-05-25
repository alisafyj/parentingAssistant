/** 推送日志状态：P1 无模板时多为 mock */
export enum ReminderPushStatus {
  PENDING = 0,
  MOCK_SENT = 1,
  SENT = 2,
  FAILED = 3,
}
