# 徕卡一瞬（com.kobbin.leica.compat17u）解剖摘要

来源：手机已安装包，`pm path` + Shizuku 复制，471 MB，12 个 dex。

## 结构
- `assets/hdrLut.png`：512×512 RGBA = **64³ 3D LUT**（Hald CLUT），HDR→显示
- `assets/leica_filter_param_m3.bin`(93KB) / `m9_snapshot.bin`(1.68MB) / `m10r_snapshot.bin`(1.6MB)
  → 按相机型号存的 **镜头 shading/暗角校正记录**（provenance 写明 shading_records 20/55/55，neutral_gain_removed=1.0），不是色彩 LUT
- `assets/lm_lut_alexa.bin` 3.3MB：ARRI Alexa LUT
- `assets/lm-ui/tone-atlas.png` 3.7MB：色调曲线图集
- 神经网络：`cacnet.onnx`(78MB，多帧降噪)、`nima-aesthetic.onnx`(12MB，美学评分)、
  `styletrans_low/high.minn`(10MB，风格迁移=徕卡色彩)、`human_segmentation_768`
- `assets/leica-v4/dsp/libQnnHtpV81.so`：高通 Hexagon NPU 加速库
- 12 个 `assets/cg/cgN.zip`：相机组配置

## 结论
它的「徕卡色彩」= 64³ HDR LUT + 神经风格迁移（NPU 跑）+ 按机型的镜头 shading 校正。
可移植的是 **64³ LUT**；神经部分依赖骁龙 NPU，Web 端搬不动。

## 图匣已移植
- `public/luts/leica-hdr.png`（原 LUT 图，67KB）
- `src/lib/hald.ts`：Hald CLUT → 图集重排
- 调色页新增按钮「徕卡原厂 HDR」
- 顺带修了一个真 bug：uniform 在 useProgram 之前设置会丢（自定义 LUT 一直不生效的根因）
