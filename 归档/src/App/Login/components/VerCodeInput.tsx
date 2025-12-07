import { Box } from "@mui/system"
import { Dispatch, SetStateAction, useEffect, useRef } from "react"
import { useTranslation } from "react-i18next"

import { Grid } from "~/system"

import FormInput from "./FormInput"
import { InputBox } from "./style"

export const CaptchaGenerator = (props: { code: string }) => {
  const { code } = props
  const canvasRef = useRef<HTMLCanvasElement>(null)

  // 生成范围随机数值
  const getRandomInt = (min: number, max: number) => {
    min = Math.ceil(min)
    max = Math.floor(max)

    return Math.floor(Math.random() * (max - min + 1)) + min
  }

  const drawCaptcha = (verCode: string) => {
    const canvas = canvasRef.current

    if (!canvas) return

    const ctx = canvas.getContext("2d")

    if (!ctx) return

    // 清空 Canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = "#FAFAFA"
    ctx.fillRect(0, 0, 110, 38)

    // const colorArr = ["#d1b16d", "#7da665", "#b02556", "#2113a8"]
    const texts = verCode.split("").map((x, index) => ({
      text: x,
      color: `rgba(${getRandomInt(0, 150)}, ${getRandomInt(0, 150)}, ${getRandomInt(0, 150)}, 1)`,
      // angle: index % 2 ? +30 * Math.random() : -30 * Math.random(),
    }))

    // 设置字体和基线
    ctx.font = "30px Arial"
    ctx.textBaseline = "middle"
    ctx.textAlign = "center"

    // 初始位置
    let x = 18
    const y = canvas.height / 2
    // 绘制每个文字
    texts.forEach(({ text, color }) => {
      // 保存上下文状态
      ctx.save()
      // 设置颜色
      ctx.fillStyle = color
      // 平移上下文到文字的绘制位置
      ctx.translate(x, y)
      // 旋转上下文
      // ctx.rotate((angle * Math.PI) / 180)
      // 绘制文字
      ctx.fillText(text, 0, 0)
      // 恢复上下文状态
      ctx.restore()
      // 更新 x 位置
      x += 25
    })

    // 添加随机干扰点
    // for (let i = 0; i < 1; i++) {
    //   ctx.beginPath()
    //   ctx.lineWidth = 2
    //   ctx.strokeStyle = "rgba(21, 21, 22, 0.3)"
    //   ctx.moveTo(getRandomInt(0, canvas.width), getRandomInt(0, canvas.height))
    //   ctx.lineTo(getRandomInt(30, canvas.width), getRandomInt(10, canvas.height))
    //   ctx.stroke()
    // }
  }

  // 组件挂载时生成验证码
  useEffect(() => {
    if (!code) return

    drawCaptcha(String(code))
  }, [code])

  return (
    <Box sx={{ borderRadius: 38, overflow: "hidden" }}>
      <canvas ref={canvasRef} width="110" height="38" />
    </Box>
  )
}

type VerCodeInputProps = {
  verCode: string
  onCallVerCode: () => Promise<void>
  inputVerCode: string
  setInputVerCode: Dispatch<SetStateAction<string>>
}

const VerCodeInput = (props: VerCodeInputProps) => {
  const { verCode, onCallVerCode, inputVerCode, setInputVerCode } = props
  const { t } = useTranslation()

  return (
    <Grid display="flex" lineHeight={1} sx={{ marginTop: 14 }}>
      <InputBox>
        <FormInput value={inputVerCode} onChange={(e) => setInputVerCode(e)} placeholder={t("请输入验证码")} />
      </InputBox>
      <Box ml={6} onClick={onCallVerCode}>
        <CaptchaGenerator code={verCode} />
        <Box fontSize={12} color="#999999" textAlign="right" mt={2} mr={6}>
          {t("换一张")}
        </Box>
      </Box>
    </Grid>
  )
}

export default VerCodeInput
