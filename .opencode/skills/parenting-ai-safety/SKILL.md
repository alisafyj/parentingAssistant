---
name: parenting-ai-safety
description: AI 育儿问答、医疗合规、紧急词安全围栏、免责声明、结构化回答。Use when editing AI assistant, emergency keywords, health advice, prenatal/baby symptom content, or medical-safety copy in 小周育儿.
---

# 小周育儿 AI 安全与医疗合规

## 触发场景

- 修改 `server/src/modules/ai` 或 `client/src/pages/ai-assistant`。
- 新增/修改紧急词、症状建议、用药建议、孕期/育儿健康内容。
- 调整 AI 回复格式、追问按钮、免责声明、医疗风险文案。

## 不可违反的规则

1. 紧急词必须后端兜底，不能只依赖前端。
2. 命中紧急风险时，返回预定义安全响应，不调用大模型，不拼接上下文。
3. 不输出诊断结论，不替代医生问诊。
4. 用药、疾病处理、症状判断必须使用归因式/科普式措辞，避免“你应该/必须”式强指令。
5. AI 回复必须带免责声明：育儿科普参考，不能替代医生诊断。
6. 回答结构优先使用 `answerType + sections + followUps`，不要随意改变前后端协议。

## 开发检查清单

- [ ] 前端输入前预检紧急词并展示就医提示。
- [ ] 后端在模型调用前二次检查。
- [ ] 命中紧急词时切断本次对话上下文。
- [ ] 回答末尾提供 1–2 个安全的追问按钮。
- [ ] 敏感健康文案有免责声明。
- [ ] 测试覆盖普通问题、紧急词、边界词、孕期紧急词。
