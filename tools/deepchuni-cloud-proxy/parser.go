package main

import (
	"bytes"
	"encoding/base64"
	"image"
	_ "image/gif"
	_ "image/jpeg"
	_ "image/png"
	"math"
	"regexp"
	"strconv"
	"strings"

	"golang.org/x/net/html"
)

type PageCount struct {
	Kind         string `json:"kind"`
	Status       int    `json:"status"`
	Rows         int    `json:"rows"`
	Read         int    `json:"read"`
	Errors       int    `json:"errors"`
	MissingRanks int    `json:"missingRanks"`
}

type TrophyItem struct {
	ID     *int   `json:"id,omitempty"`
	Name   string `json:"name"`
	Color  string `json:"color"`
	ImgKey string `json:"-"`
}

type ClassEmblem struct {
	Base  int `json:"base"`
	Medal int `json:"medal"`
}

type CharHint struct {
	Name  string `json:"name,omitempty"`
	ImgID *int   `json:"imgId,omitempty"`
}

type PlayerInfo struct {
	Name                  string       `json:"name,omitempty"`
	Rating                float64      `json:"rating,omitempty"`
	Level                 *int         `json:"level,omitempty"`
	RebornCount           *int         `json:"reborn_count,omitempty"`
	Reincarnation         *int         `json:"reincarnation,omitempty"`
	FriendCode            string       `json:"friend_code,omitempty"`
	RatingPossession      string       `json:"rating_possession,omitempty"`
	ClassEmblem           *ClassEmblem `json:"class_emblem,omitempty"`
	Trophy                *TrophyItem  `json:"trophy,omitempty"`
	TrophySub1            *TrophyItem  `json:"trophySub1,omitempty"`
	TrophySub2            *TrophyItem  `json:"trophySub2,omitempty"`
	EquippedTrophyImgKey  string       `json:"-"`
	EquippedTrophyImgKeys [3]string    `json:"-"`
	Character             *CharItem    `json:"character,omitempty"`
	EquippedCharacterHint *CharHint    `json:"equippedCharacterHint,omitempty"`
}

type ScoreItem struct {
	ID         *int   `json:"id,omitempty"`
	Title      string `json:"title"`
	Score      int    `json:"score"`
	LevelIndex int    `json:"level_index"`
	FullCombo  string `json:"full_combo,omitempty"`
	FullChain  string `json:"full_chain,omitempty"`
	Clear      string `json:"clear,omitempty"`
}

type RecentItem struct {
	ID         *int   `json:"id,omitempty"`
	Title      string `json:"title"`
	Score      int    `json:"score"`
	LevelIndex int    `json:"level_index"`
	FullCombo  string `json:"full_combo,omitempty"`
	FullChain  string `json:"full_chain,omitempty"`
	Clear      string `json:"clear,omitempty"`
	PlayTime   string `json:"play_time,omitempty"`
	Track      *int   `json:"track,omitempty"`
}

type CharItem struct {
	ID       *int   `json:"id,omitempty"`
	Name     string `json:"name"`
	Level    *int   `json:"level"`
	Equipped bool   `json:"equipped,omitempty"`
}

type CollectionItem struct {
	ID   *int   `json:"id,omitempty"`
	Name string `json:"name"`
}

type PenguinPart struct {
	ID      *int   `json:"id,omitempty"`
	Name    string `json:"name,omitempty"`
	IconURL string `json:"iconUrl,omitempty"`
}

type PenguinAvatar struct {
	Parts        map[string]PenguinPart `json:"parts,omitempty"`
	Layers       map[string]string      `json:"layers,omitempty"`
	Fingerprints map[string]string      `json:"fingerprints,omitempty"`
}

type SyncPacket struct {
	Mode              string                      `json:"mode"`
	Region            string                      `json:"region"`
	SyncPenguinOutfit *bool                       `json:"syncPenguinOutfit,omitempty"`
	Player            PlayerInfo                  `json:"player"`
	Scores            []ScoreItem                 `json:"scores"`
	Recents           []RecentItem                `json:"recents,omitempty"`
	Characters        []CharItem                  `json:"characters"`
	Trophies          []TrophyItem                `json:"trophies"`
	Collections       map[string][]CollectionItem `json:"collections"`
	Penguin           *PenguinAvatar              `json:"penguin,omitempty"`
	Pages             []PageCount                 `json:"pages"`
	// HTML forwards the NET home page so the site parses OVER POWER / board with its single parser
	// (parseChunithmHomeHtml224) and can keep a diagnostic sample when the board is not recognised.
	HTML map[string]string `json:"html,omitempty"`
}

var reHomeNoise = regexp.MustCompile(`(?is)<script\b.*?</script>|<style\b.*?</style>|<noscript\b.*?</noscript>|<!--.*?-->`)

// homeHTMLForSite drops scripts, styles and comments and caps the page at 256 KiB.
func homeHTMLForSite(raw string) string {
	s := reHomeNoise.ReplaceAllString(raw, "")
	const maxBytes = 256 * 1024
	if len(s) > maxBytes {
		s = s[:maxBytes]
	}
	return strings.ToValidUTF8(s, "")
}

var (
	reImgDigit    = regexp.MustCompile(`(?i)(?:_|^)0?(\d|comma|dot|period)\.(?:png|webp)$`)
	reRatingImg   = regexp.MustCompile(`(?i)rating_[a-z0-9]+_0?([0-9]|comma|period|dot)\.(?:png|webp)`)
	reRatingFloat = regexp.MustCompile(`\b([12]?\d\.\d{2})\b`)
	reFriendCode  = regexp.MustCompile(`(\d{10,20})`)
	reFriendText  = regexp.MustCompile(`(?i)(?:好友(?:代码|码)|フレンドコード)[^\d]{0,16}(\d{10,20})`)
	reCEBase      = regexp.MustCompile(`(?i)classemblem_base_0?([1-6])`)
	reCEMedal     = regexp.MustCompile(`(?i)classemblem_(?:medal|top)_0?([1-6])`)
	// Board = profile box background images/profile_<tier>.png (normal = no board); confirmed on CN NET.
	reBoardPoss   = regexp.MustCompile(`(?i)/images/profile_(normal|silver|gold|platina|platinum|rainbow)\.png`)
	reCharaImgID  = regexp.MustCompile(`(\d{3,6})`)
	reBgDiff      = regexp.MustCompile(`(?i)bg_(basic|advanced|expert|master|ultima|worlds?_?end)`)
	reMusicLevel  = regexp.MustCompile(`(?i)musiclevel_(basic|advanced|expert|master|ultima|ultimate|worlds?_?end)\.(?:png|webp)`)
	reClearLamp   = regexp.MustCompile(`(?i)(catastrophy|absolute|brave|hard|failed|clear)\.png`)
	reRankText    = regexp.MustCompile(`(?i)(?:RANK|Lv\.?|等级)\s*[:：]?\s*(\d{1,3})`)
	reDigitsOnly  = regexp.MustCompile(`\D+`)
	reNonNumDot   = regexp.MustCompile(`[^\d.]`)
	reLeadLv      = regexp.MustCompile(`(?i)^(?:Lv\.?\s*\d+\s*|\d+\s+)`)
	reBgURL       = regexp.MustCompile(`(?i)url\(\s*['"]?([^'")\s]+)['"]?\s*\)`)
	reTrophyImgID = regexp.MustCompile(`(?i)(?:honor_image|trophy_image|trophy|honor)[_-]0*(\d{2,6})\.(?:png|webp|jpg)`)
	reNextPage    = regexp.MustCompile(`(?i)^(?:下一页|下一頁|次へ|次のページ|next|[>›»])$`)
)

func attr(n *html.Node, key string) string {
	for _, a := range n.Attr {
		if a.Key == key {
			return a.Val
		}
	}
	return ""
}

func hasClass(n *html.Node, name string) bool {
	if n == nil || n.Type != html.ElementNode {
		return false
	}
	for _, c := range strings.Fields(attr(n, "class")) {
		if c == name {
			return true
		}
	}
	return false
}

func hasAnyClass(n *html.Node, names ...string) bool {
	if n == nil || n.Type != html.ElementNode {
		return false
	}
	fields := strings.Fields(attr(n, "class"))
	for _, c := range fields {
		for _, want := range names {
			if c == want {
				return true
			}
		}
	}
	return false
}

func hasClassSubstring(n *html.Node, sub string) bool {
	return n != nil && n.Type == html.ElementNode && strings.Contains(attr(n, "class"), sub)
}

func walk(n *html.Node, fn func(*html.Node) bool) {
	if n == nil {
		return
	}
	if !fn(n) {
		return
	}
	for c := n.FirstChild; c != nil; c = c.NextSibling {
		walk(c, fn)
	}
}

func findFirst(root *html.Node, pred func(*html.Node) bool) *html.Node {
	var hit *html.Node
	walk(root, func(n *html.Node) bool {
		if hit != nil {
			return false
		}
		if n != root && pred(n) {
			hit = n
			return false
		}
		return true
	})
	return hit
}

func findAll(root *html.Node, pred func(*html.Node) bool) []*html.Node {
	var out []*html.Node
	walk(root, func(n *html.Node) bool {
		if n != root && pred(n) {
			out = append(out, n)
		}
		return true
	})
	return out
}

func closest(n *html.Node, pred func(*html.Node) bool) *html.Node {
	for cur := n; cur != nil; cur = cur.Parent {
		if pred(cur) {
			return cur
		}
	}
	return nil
}

func nodeText(n *html.Node) string {
	if n == nil {
		return ""
	}
	var sb strings.Builder
	walk(n, func(cur *html.Node) bool {
		if cur.Type == html.ElementNode && (cur.Data == "script" || cur.Data == "style") {
			return false
		}
		if cur.Type == html.TextNode {
			sb.WriteString(cur.Data)
		}
		return true
	})
	return strings.TrimSpace(strings.Join(strings.Fields(sb.String()), " "))
}

func nodeTextExcluding(n *html.Node, excludeClasses ...string) string {
	if n == nil {
		return ""
	}
	var sb strings.Builder
	walk(n, func(cur *html.Node) bool {
		if cur.Type == html.ElementNode {
			if cur.Data == "script" || cur.Data == "style" || hasAnyClass(cur, excludeClasses...) {
				return false
			}
		}
		if cur.Type == html.TextNode {
			sb.WriteString(cur.Data)
		}
		return true
	})
	return strings.TrimSpace(strings.Join(strings.Fields(sb.String()), " "))
}

func collectImgSrcs(n *html.Node) []string {
	var out []string
	walk(n, func(cur *html.Node) bool {
		if cur.Type == html.ElementNode && cur.Data == "img" {
			if s := attr(cur, "src"); s != "" {
				out = append(out, s)
			}
		}
		return true
	})
	return out
}

func collectStylesAndClasses(n *html.Node) string {
	var parts []string
	walk(n, func(cur *html.Node) bool {
		if cur.Type == html.ElementNode {
			if c := attr(cur, "class"); c != "" {
				parts = append(parts, c)
			}
			if st := attr(cur, "style"); st != "" {
				parts = append(parts, st)
			}
			if cur.Data == "img" {
				if s := attr(cur, "src"); s != "" {
					parts = append(parts, s)
				}
			}
		}
		return true
	})
	return strings.Join(parts, " ")
}

func imageDigits(n *html.Node) string {
	var sb strings.Builder
	for _, src := range collectImgSrcs(n) {
		fname := src
		if idx := strings.LastIndex(fname, "/"); idx >= 0 {
			fname = fname[idx+1:]
		}
		if idx := strings.Index(fname, "?"); idx >= 0 {
			fname = fname[:idx]
		}
		if m := reImgDigit.FindStringSubmatch(fname); len(m) == 2 {
			d := strings.ToLower(m[1])
			if len(d) == 1 && d[0] >= '0' && d[0] <= '9' {
				sb.WriteString(d)
			} else {
				sb.WriteByte('.')
			}
		}
	}
	return sb.String()
}

func numericText(n *html.Node) string {
	if n == nil {
		return ""
	}
	if d := imageDigits(n); d != "" {
		return d
	}
	return reNonNumDot.ReplaceAllString(nodeText(n), "")
}

func inputInt(root *html.Node, names ...string) *int {
	if root == nil {
		return nil
	}
	inp := findFirst(root, func(n *html.Node) bool {
		if n.Type != html.ElementNode || n.Data != "input" {
			return false
		}
		nm := attr(n, "name")
		for _, want := range names {
			if nm == want {
				return true
			}
		}
		return false
	})
	if inp == nil {
		return nil
	}
	v := strings.TrimSpace(attr(inp, "value"))
	if num, err := strconv.Atoi(v); err == nil {
		return &num
	}
	return nil
}

func isBlockedNode(n *html.Node) bool {
	return closest(n, func(cur *html.Node) bool {
		if cur.Type != html.ElementNode {
			return false
		}
		if attr(cur, "data-owned") == "false" {
			return true
		}
		return hasAnyClass(cur, "locked", "unowned", "not_owned", "not_get", "not_acquired")
	}) != nil
}

var reHonorBgColor = regexp.MustCompile(`(?i)(?:honor_bg|trophy_bg|honor_block|exchange_trophy)_([a-z0-9_]+)`)

func colorFromFrame(frame string) string {
	low := strings.ToLower(frame)
	for _, m := range reHonorBgColor.FindAllStringSubmatch(low, -1) {
		if len(m) != 2 {
			continue
		}
		switch m[1] {
		case "rainbow", "kop", "staff", "maimai", "phoenix_r":
			return "rainbow"
		case "platina", "platinum", "master", "ongeki", "pjsk", "geki", "phoenix_p":
			return "platina"
		case "gold", "expert", "phoenix_g":
			return "gold"
		case "silver":
			return "silver"
		case "copper", "bronze":
			return "copper"
		case "ultima":
			return "ultima"
		case "sp", "img":
			return "image"
		case "normal":
			return "normal"
		}
	}
	switch {
	case strings.Contains(low, "honor_image") || strings.Contains(low, "honor_block_sp"):
		return "image"
	case strings.Contains(low, "rainbow") || strings.Contains(low, "phoenix_r"):
		return "rainbow"
	case strings.Contains(low, "platina") || strings.Contains(low, "platinum") || strings.Contains(low, "phoenix_p"):
		return "platina"
	case strings.Contains(low, "gold") || strings.Contains(low, "phoenix_g"):
		return "gold"
	case strings.Contains(low, "silver"):
		return "silver"
	case strings.Contains(low, "copper") || strings.Contains(low, "bronze"):
		return "copper"
	case strings.Contains(low, "ultima"):
		return "ultima"
	case strings.Contains(low, "ongeki") || strings.Contains(low, "pjsk"):
		return "platina"
	case strings.Contains(low, "maimai") || strings.Contains(low, "kop") || strings.Contains(low, "staff"):
		return "rainbow"
	default:
		return "normal"
	}
}

func extractTrophyImgInfo(node *html.Node) (string, *int) {
	if node == nil {
		return "", nil
	}
	var urls []string
	walk(node, func(cur *html.Node) bool {
		if cur.Type != html.ElementNode {
			return true
		}
		if st := attr(cur, "style"); st != "" {
			for _, m := range reBgURL.FindAllStringSubmatch(st, -1) {
				if len(m) == 2 {
					urls = append(urls, m[1])
				}
			}
		}
		if cur.Data == "img" {
			if s := attr(cur, "src"); s != "" {
				urls = append(urls, s)
			}
		}
		return true
	})
	var bestKey string
	var bestID *int
	for _, raw := range urls {
		clean := raw
		if idx := strings.Index(clean, "?"); idx >= 0 {
			clean = clean[:idx]
		}
		fname := clean
		if idx := strings.LastIndex(fname, "/"); idx >= 0 {
			fname = fname[idx+1:]
		}
		low := strings.ToLower(fname)
		if low == "" {
			continue
		}
		if m := reTrophyImgID.FindStringSubmatch(low); len(m) == 2 {
			if v, err := strconv.Atoi(m[1]); err == nil && v > 0 {
				bestID = &v
			}
		}
		// Skip generic color plate backgrounds and UI icons; keep unique image-trophy files.
		isGeneric := strings.HasPrefix(low, "honor_bg_") ||
			strings.HasPrefix(low, "trophy_bg_") ||
			strings.HasPrefix(low, "profile_") ||
			strings.HasPrefix(low, "rating_") ||
			strings.HasPrefix(low, "classemblem_") ||
			strings.HasPrefix(low, "musiclevel_") ||
			strings.HasPrefix(low, "bg_") ||
			strings.HasPrefix(low, "icon_") ||
			strings.HasPrefix(low, "btn_") ||
			strings.Contains(low, "arrow") ||
			strings.Contains(low, "frame_")
		lowClean := strings.ToLower(clean)
		if !isGeneric && (strings.Contains(low, "honor") || strings.Contains(low, "trophy") || strings.Contains(lowClean, "/img/") || strings.Contains(lowClean, "/images/")) {
			bestKey = low
		}
	}
	return bestKey, bestID
}

func isTrophyNoiseLabel(s string) bool {
	s = strings.TrimSpace(s)
	if s == "" {
		return true
	}
	switch s {
	case "変更", "变更", "設定", "设定", "装備中", "装备中", "佩戴中", "使用中", "セット中", "メイン", "メイン設定中", "サブ1", "サブ2", "称号", "未設定", "未设定":
		return true
	}
	return false
}

func parseTrophyNode(node *html.Node) *TrophyItem {
	// Primary title text selectors (NEVER match honor_get_text here unless standalone fallback:
	// on CHUNITHM-NET /mobile/collection/trophy/, .honor_get_text is the unlock condition text).
	label := findFirst(node, func(n *html.Node) bool {
		return hasAnyClass(n, "player_honor_text_view", "player_honor_text", "honor_now_text_view", "honor_now_text", "honor_text_view", "honor_text", "trophy_text", "trophy_name", "honor_name", "honor_block_text", "trophy_block_text") ||
			hasClassSubstring(n, "player_honor_text") || hasClassSubstring(n, "trophy_text") || hasClassSubstring(n, "trophy_name")
	})
	if label == nil && !hasClass(node, "honor_block_sp") {
		label = findFirst(node, func(n *html.Node) bool { return hasClass(n, "honor_get_text") })
	}
	name := ""
	if label != nil {
		name = nodeText(label)
	}
	if isTrophyNoiseLabel(name) {
		name = ""
	}
	if name == "" {
		if img := findFirst(node, func(n *html.Node) bool {
			return n.Type == html.ElementNode && n.Data == "img" && (attr(n, "alt") != "" || attr(n, "title") != "")
		}); img != nil {
			cand := strings.TrimSpace(attr(img, "alt"))
			if cand == "" {
				cand = strings.TrimSpace(attr(img, "title"))
			}
			if !isTrophyNoiseLabel(cand) {
				name = cand
			}
		}
	}
	if name == "" {
		if t := strings.TrimSpace(attr(node, "title")); !isTrophyNoiseLabel(t) {
			name = t
		}
	}
	if name == "" && !hasClass(node, "honor_block_sp") && (hasClassSubstring(node, "honor") || hasClassSubstring(node, "trophy")) {
		cand := nodeTextExcluding(node, "btn", "button", "honor_set_btn", "trophy_set_btn", "honor_explain", "trophy_explain", "honor_get_block", "honor_get_text")
		if len([]rune(cand)) <= 80 && !isTrophyNoiseLabel(cand) {
			name = cand
		}
	}
	scope := closest(node, func(n *html.Node) bool { return n.Type == html.ElementNode && n.Data == "form" })
	if scope == nil {
		scope = node
	}
	id := inputInt(scope, "trophy", "honor", "idx", "trophyId")
	if id == nil {
		for _, k := range []string{"data-trophy-id", "data-honor-id", "data-idx"} {
			if raw := strings.TrimSpace(attr(node, k)); raw != "" {
				if v, err := strconv.Atoi(raw); err == nil && v >= 0 {
					id = &v
					break
				}
			}
		}
	}
	imgKey, imgID := extractTrophyImgInfo(node)
	if id == nil && imgID != nil {
		id = imgID
	}
	if name == "" && id == nil && imgKey == "" {
		return nil
	}
	color := colorFromFrame(collectStylesAndClasses(node))
	if color == "normal" && imgKey != "" {
		color = "image"
	}
	return &TrophyItem{
		ID:     id,
		Name:   name,
		Color:  color,
		ImgKey: imgKey,
	}
}

func parsePlayerDoc(doc *html.Node, rawHTML string, p *PlayerInfo) bool {
	nameEl := findFirst(doc, func(n *html.Node) bool { return hasClass(n, "player_name_in") })
	if nameEl == nil {
		nameEl = findFirst(doc, func(n *html.Node) bool { return hasClass(n, "player_name") })
	}
	if nameEl != nil {
		name := strings.TrimSpace(reLeadLv.ReplaceAllString(nodeTextExcluding(nameEl, "player_lv", "player_lv_num", "player_reborn", "player_reborn_num"), ""))
		if name != "" {
			p.Name = name
		}
	}

	ratingBlock := findFirst(doc, func(n *html.Node) bool { return hasAnyClass(n, "player_rating_num_block", "player_rating") })
	if ratingBlock != nil {
		rVal, err := strconv.ParseFloat(numericText(ratingBlock), 64)
		if err != nil || rVal <= 0 || rVal >= 30 {
			var sb strings.Builder
			for _, src := range collectImgSrcs(ratingBlock) {
				if m := reRatingImg.FindStringSubmatch(src); len(m) == 2 {
					d := strings.ToLower(m[1])
					if len(d) == 1 && d[0] >= '0' && d[0] <= '9' {
						sb.WriteString(d)
					} else {
						sb.WriteByte('.')
					}
				}
			}
			if raw, err2 := strconv.ParseFloat(sb.String(), 64); err2 == nil && raw > 0 {
				if raw >= 100 {
					raw = raw / 100.0
				}
				rVal = raw
			}
		}
		if rVal <= 0 || rVal >= 30 {
			if m := reRatingFloat.FindStringSubmatch(nodeText(ratingBlock)); len(m) == 2 {
				if raw, err2 := strconv.ParseFloat(m[1], 64); err2 == nil {
					rVal = raw
				}
			}
		}
		if rVal > 0 && rVal < 30 {
			p.Rating = math.Round(rVal*100) / 100
		}
	}

	if lvEl := findFirst(doc, func(n *html.Node) bool { return hasAnyClass(n, "player_lv_num", "player_lv") }); lvEl != nil {
		d := reDigitsOnly.ReplaceAllString(numericText(lvEl), "")
		if v, err := strconv.Atoi(d); err == nil && v >= 1 && v <= 999 {
			p.Level = &v
		}
	}
	if rebEl := findFirst(doc, func(n *html.Node) bool { return hasAnyClass(n, "player_reborn_num", "player_reborn") }); rebEl != nil {
		d := reDigitsOnly.ReplaceAllString(numericText(rebEl), "")
		if v, err := strconv.Atoi(d); err == nil && v >= 0 && v <= 99 {
			p.RebornCount = &v
			p.Reincarnation = &v
		}
	}

	extractEquippedTrophyFromDoc(doc, p)

	if p.FriendCode == "" {
		fcNodes := findAll(doc, func(n *html.Node) bool {
			return hasAnyClass(n, "user_data_friend_code", "friend_code") || hasClassSubstring(n, "friend_code")
		})
		for _, fc := range fcNodes {
			if hidden := findFirst(fc, func(n *html.Node) bool { return strings.Contains(attr(n, "style"), "none") }); hidden != nil {
				if m := reFriendCode.FindStringSubmatch(strings.ReplaceAll(nodeText(hidden), " ", "")); len(m) == 2 {
					p.FriendCode = m[1]
					break
				}
			}
			if m := reFriendCode.FindStringSubmatch(strings.ReplaceAll(nodeText(fc), " ", "")); len(m) == 2 {
				p.FriendCode = m[1]
				break
			}
		}
		if p.FriendCode == "" {
			if m := reFriendText.FindStringSubmatch(nodeText(doc)); len(m) == 2 {
				p.FriendCode = m[1]
			}
		}
	}

	allMeta := collectStylesAndClasses(doc) + " " + rawHTML
	base, medal := 0, 0
	if m := reCEBase.FindStringSubmatch(allMeta); len(m) == 2 {
		base, _ = strconv.Atoi(m[1])
	}
	if m := reCEMedal.FindStringSubmatch(allMeta); len(m) == 2 {
		medal, _ = strconv.Atoi(m[1])
	}
	if base > 0 || medal > 0 {
		p.ClassEmblem = &ClassEmblem{Base: base, Medal: medal}
	}
	if m := reBoardPoss.FindStringSubmatch(allMeta); len(m) == 2 {
		b := strings.ToLower(m[1])
		switch b {
		case "platinum":
			b = "platina"
		case "normal":
			b = "none"
		}
		p.RatingPossession = b
	}

	if charaBox := findFirst(doc, func(n *html.Node) bool { return hasAnyClass(n, "player_chara", "player_chara_image", "character_image_box") }); charaBox != nil {
		img := findFirst(charaBox, func(n *html.Node) bool { return n.Type == html.ElementNode && n.Data == "img" })
		var imgID *int
		cName := ""
		if img != nil {
			if m := reCharaImgID.FindStringSubmatch(attr(img, "src")); len(m) == 2 {
				if v, err := strconv.Atoi(m[1]); err == nil {
					imgID = &v
				}
			}
			cName = strings.TrimSpace(attr(img, "alt"))
		}
		if nameNode := findFirst(doc, func(n *html.Node) bool { return hasAnyClass(n, "player_chara_name", "character_image_box_name") }); nameNode != nil {
			if t := nodeText(nameNode); t != "" {
				cName = t
			}
		}
		if cName != "" || imgID != nil {
			p.EquippedCharacterHint = &CharHint{Name: cName, ImgID: imgID}
		}
	}

	return p.Name != "" || p.Rating > 0 || p.Level != nil || p.FriendCode != "" || p.Trophy != nil
}

func diffIndexFromKind(kind string) int {
	switch kind {
	case "basic":
		return 0
	case "advanced":
		return 1
	case "expert":
		return 2
	case "master":
		return 3
	case "ultima":
		return 4
	case "worldsEnd":
		return 5
	default:
		return -1
	}
}

func parseScoresDoc(doc *html.Node, kind string, out *[]ScoreItem) PageCount {
	rep := PageCount{Kind: kind, Status: 200}
	titles := findAll(doc, func(n *html.Node) bool { return hasAnyClass(n, "music_title", "musiclist_worldsend_title") })
	for _, titleEl := range titles {
		if closest(titleEl.Parent, func(n *html.Node) bool { return hasAnyClass(n, "music_title", "musiclist_worldsend_title") }) != nil {
			continue
		}
		card := closest(titleEl, func(n *html.Node) bool {
			return (n.Type == html.ElementNode && n.Data == "form") || hasClass(n, "musiclist_box")
		})
		if card == nil {
			card = titleEl.Parent
		}
		title := nodeText(titleEl)
		holder := closest(card, func(n *html.Node) bool { return hasClassSubstring(n, "bg_") })
		if holder == nil {
			holder = findFirst(card, func(n *html.Node) bool { return hasClassSubstring(n, "bg_") })
		}
		idx := diffIndexFromKind(kind)
		if holder != nil {
			if m := reBgDiff.FindStringSubmatch(attr(holder, "class")); len(m) == 2 {
				d := strings.ToLower(m[1])
				if strings.HasPrefix(d, "world") {
					idx = 5
				} else {
					idx = diffIndexFromKind(d)
				}
			}
		}
		rep.Rows++
		if idx < 0 {
			rep.Errors++
			continue
		}
		area := findFirst(card, func(n *html.Node) bool { return hasClass(n, "play_musicdata_score_text") })
		if area == nil {
			area = findFirst(card, func(n *html.Node) bool { return hasClass(n, "play_musicdata_highscore") })
		}
		var candidates []*html.Node
		if area != nil {
			candidates = append(candidates, findAll(area, func(n *html.Node) bool {
				return n.Type == html.ElementNode && (n.Data == "span" || n.Data == "b" || n.Data == "strong")
			})...)
			candidates = append(candidates, area)
		} else {
			candidates = findAll(card, func(n *html.Node) bool { return hasClass(n, "text_b") })
		}

		scoreStr := ""
		for _, c := range candidates {
			s := reDigitsOnly.ReplaceAllString(numericText(c), "")
			if len(s) >= 1 && len(s) <= 7 {
				scoreStr = s
				break
			}
		}
		if scoreStr == "" {
			continue
		}
		score, err := strconv.Atoi(scoreStr)
		if err != nil || score < 0 || score > 1010000 || title == "" {
			rep.Errors++
			continue
		}
		icons := strings.ToLower(strings.Join(collectImgSrcs(card), " "))
		fc := ""
		if score == 1010000 || strings.Contains(icons, "alljusticecritical") || strings.Contains(icons, "icon_ajc") {
			fc = "alljusticecritical"
		} else if strings.Contains(icons, "alljustice") {
			fc = "alljustice"
		} else if strings.Contains(icons, "fullcombo") {
			fc = "fullcombo"
		}
		fch := ""
		if strings.Contains(icons, "fullchain2") || strings.Contains(icons, "fullchain3") || strings.Contains(icons, "fullchain_gold") {
			fch = "fullchain2"
		} else if strings.Contains(icons, "fullchain") {
			fch = "fullchain"
		}
		clear := ""
		if m := reClearLamp.FindStringSubmatch(icons); len(m) == 2 {
			clear = strings.ToLower(m[1])
		}
		*out = append(*out, ScoreItem{
			ID:         inputInt(card, "idx"),
			Title:      title,
			Score:      score,
			LevelIndex: idx,
			FullCombo:  fc,
			FullChain:  fch,
			Clear:      clear,
		})
		rep.Read++
	}
	return rep
}

func parsePlaylogDoc(doc *html.Node, out *[]RecentItem) PageCount {
	rep := PageCount{Kind: "playlog", Status: 200}
	cards := findAll(doc, func(n *html.Node) bool {
		return hasClass(n, "frame02") && findFirst(n, func(c *html.Node) bool { return hasClass(c, "play_musicdata_title") }) != nil
	})
	for _, card := range cards {
		if len(*out) >= 50 {
			break
		}
		rep.Rows++
		titleEl := findFirst(card, func(n *html.Node) bool { return hasClass(n, "play_musicdata_title") })
		scoreEl := findFirst(card, func(n *html.Node) bool { return hasClass(n, "play_musicdata_score_text") })
		title := nodeText(titleEl)
		scoreStr := reDigitsOnly.ReplaceAllString(numericText(scoreEl), "")
		if title == "" || scoreStr == "" {
			rep.Errors++
			continue
		}
		score, err := strconv.Atoi(scoreStr)
		if err != nil || score < 0 || score > 1010000 {
			rep.Errors++
			continue
		}
		idx := -1
		for _, src := range collectImgSrcs(card) {
			if m := reMusicLevel.FindStringSubmatch(src); len(m) == 2 {
				d := strings.ToLower(m[1])
				switch {
				case strings.HasPrefix(d, "world"):
					idx = 5
				case d == "ultimate":
					idx = 4
				default:
					idx = diffIndexFromKind(d)
				}
				break
			}
		}
		if idx < 0 {
			if m := reBgDiff.FindStringSubmatch(collectStylesAndClasses(card)); len(m) == 2 {
				d := strings.ToLower(m[1])
				if strings.HasPrefix(d, "world") {
					idx = 5
				} else {
					idx = diffIndexFromKind(d)
				}
			}
		}
		if idx < 0 {
			rep.Errors++
			continue
		}
		playTime := nodeText(findFirst(card, func(n *html.Node) bool { return hasClass(n, "play_datalist_date") }))
		var trackPtr *int
		if trEl := findFirst(card, func(n *html.Node) bool { return hasClass(n, "play_track_text") }); trEl != nil {
			if trStr := reDigitsOnly.ReplaceAllString(nodeText(trEl), ""); trStr != "" {
				if v, err := strconv.Atoi(trStr); err == nil && v > 0 && v <= 20 {
					trackPtr = &v
				}
			}
		}
		icons := strings.ToLower(strings.Join(collectImgSrcs(card), " "))
		fc := ""
		if score == 1010000 || strings.Contains(icons, "alljusticecritical") || strings.Contains(icons, "icon_ajc") {
			fc = "alljusticecritical"
		} else if strings.Contains(icons, "alljustice") {
			fc = "alljustice"
		} else if strings.Contains(icons, "fullcombo") {
			fc = "fullcombo"
		}
		fch := ""
		if strings.Contains(icons, "fullchain2") || strings.Contains(icons, "fullchain3") || strings.Contains(icons, "fullchain_gold") {
			fch = "fullchain2"
		} else if strings.Contains(icons, "fullchain") {
			fch = "fullchain"
		}
		clear := ""
		if m := reClearLamp.FindStringSubmatch(icons); len(m) == 2 {
			clear = strings.ToLower(m[1])
		}
		*out = append(*out, RecentItem{
			ID:         inputInt(card, "idx"),
			Title:      title,
			Score:      score,
			LevelIndex: idx,
			FullCombo:  fc,
			FullChain:  fch,
			Clear:      clear,
			PlayTime:   playTime,
			Track:      trackPtr,
		})
		rep.Read++
	}
	return rep
}

func parseCharactersDoc(doc *html.Node, kind string, p *PlayerInfo, out *[]CharItem) PageCount {
	rep := PageCount{Kind: kind, Status: 200}
	nameClasses := []string{"character_name_block", "list_chara_name", "character_name", "chara_name", "character_image_box_name", "character_list_name"}
	names := findAll(doc, func(n *html.Node) bool { return hasAnyClass(n, nameClasses...) })
	for _, node := range names {
		if isBlockedNode(node) || closest(node.Parent, func(n *html.Node) bool { return hasAnyClass(n, nameClasses...) }) != nil {
			continue
		}
		card := closest(node, func(n *html.Node) bool {
			return (hasClass(n, "box01") && hasClass(n, "w420")) ||
				hasAnyClass(n, "character_box", "list_chara_box", "character_list_box") ||
				(n.Type == html.ElementNode && n.Data == "form")
		})
		if card == nil {
			card = node.Parent
		}
		rankNode := findFirst(card, func(n *html.Node) bool {
			return hasAnyClass(n, "character_list_rank_num", "character_lv_box_num", "character_rank_num", "character_rank", "chara_rank", "list_chara_rank", "character_lv")
		})
		var lvPtr *int
		if rankNode != nil {
			d := reDigitsOnly.ReplaceAllString(numericText(rankNode), "")
			if v, err := strconv.Atoi(d); err == nil && v >= 1 && v <= 200 {
				lvPtr = &v
			}
		}
		if lvPtr == nil {
			if m := reRankText.FindStringSubmatch(nodeText(card)); len(m) == 2 {
				if v, err := strconv.Atoi(m[1]); err == nil && v >= 1 && v <= 200 {
					lvPtr = &v
				}
			}
		}
		name := nodeText(node)
		id := inputInt(card, "chara", "character", "idx")
		if id == nil {
			if rawID := attr(card, "data-chara-id"); rawID != "" {
				if v, err := strconv.Atoi(rawID); err == nil {
					id = &v
				}
			}
		}
		metaStr := strings.ToLower(attr(card, "class") + " " + nodeText(card) + " " + strings.Join(collectImgSrcs(card), " "))
		equipped := hasClass(node, "character_image_box_name") ||
			strings.Contains(metaStr, "is-equipped") ||
			strings.Contains(metaStr, "character_current") ||
			strings.Contains(metaStr, "icon_set_on") ||
			strings.Contains(metaStr, "装备中") ||
			strings.Contains(metaStr, "セット中")
		rep.Rows++
		if name == "" && id == nil {
			rep.Errors++
			continue
		}
		entry := CharItem{ID: id, Name: name, Level: lvPtr, Equipped: equipped}
		if equipped {
			copyEntry := entry
			p.Character = &copyEntry
		}
		*out = append(*out, entry)
		rep.Read++
		if lvPtr == nil {
			rep.MissingRanks++
		}
	}
	return rep
}

func setPlayerTrophySlot(p *PlayerInfo, slot int, t *TrophyItem) {
	if p == nil || t == nil || slot < 0 || slot > 2 {
		return
	}
	if t.ImgKey != "" && p.EquippedTrophyImgKeys[slot] == "" {
		p.EquippedTrophyImgKeys[slot] = t.ImgKey
		if slot == 0 && p.EquippedTrophyImgKey == "" {
			p.EquippedTrophyImgKey = t.ImgKey
		}
	}
	if t.Name == "" && t.ID == nil {
		return
	}
	var dst **TrophyItem
	switch slot {
	case 0:
		dst = &p.Trophy
	case 1:
		dst = &p.TrophySub1
	case 2:
		dst = &p.TrophySub2
	}
	if *dst == nil || ((*dst).Name == "" && t.Name != "") || ((*dst).ID == nil && t.ID != nil) {
		cp := *t
		*dst = &cp
	}
}

func extractEquippedTrophyFromDoc(doc *html.Node, p *PlayerInfo) {
	if doc == nil || p == nil {
		return
	}
	// Match individual honor plate nodes (.player_honor_short) — NEVER outer wrappers
	// like .player_honor_box / .player_honor that contain all 3 slots!
	isHonorPlate := func(n *html.Node) bool {
		if n == nil || n.Type != html.ElementNode {
			return false
		}
		return hasClass(n, "player_honor_short") || hasClassSubstring(n, "player_honor_short") || hasClassSubstring(n, "player_honor_sub")
	}
	plates := findAll(doc, isHonorPlate)
	slot := 0
	for _, honor := range plates {
		if slot >= 3 {
			break
		}
		if isBlockedNode(honor) || closest(honor.Parent, isHonorPlate) != nil {
			continue
		}
		t := parseTrophyNode(honor)
		if t == nil {
			continue
		}
		if t.ImgKey == "" && t.Name == "" && t.ID == nil {
			continue
		}
		setPlayerTrophySlot(p, slot, t)
		slot++
	}
	// Fallback 1: honor_block / trophy_current / honor_current if no .player_honor_short exists
	if slot == 0 {
		isFallbackHolder := func(n *html.Node) bool {
			if n == nil || n.Type != html.ElementNode {
				return false
			}
			return hasAnyClass(n, "honor_block", "player_honor_main", "trophy_current", "honor_current") ||
				hasClassSubstring(n, "honor_block_")
		}
		for _, honor := range findAll(doc, isFallbackHolder) {
			if slot >= 3 {
				break
			}
			if isBlockedNode(honor) || closest(honor.Parent, isFallbackHolder) != nil {
				continue
			}
			t := parseTrophyNode(honor)
			if t == nil || (t.ImgKey == "" && t.Name == "" && t.ID == nil) {
				continue
			}
			setPlayerTrophySlot(p, slot, t)
			slot++
		}
	}
	// Fallback 2: direct .player_honor_text / .player_honor_text_view even without outer plate class
	if slot == 0 {
		isHonorText := func(n *html.Node) bool {
			return n != nil && n.Type == html.ElementNode && (hasAnyClass(n, "player_honor_text", "player_honor_text_view") || hasClassSubstring(n, "player_honor_text"))
		}
		for _, lbl := range findAll(doc, isHonorText) {
			if slot >= 3 {
				break
			}
			if isBlockedNode(lbl) || closest(lbl.Parent, isHonorText) != nil {
				continue
			}
			cand := nodeText(lbl)
			if isTrophyNoiseLabel(cand) {
				continue
			}
			frameStr := collectStylesAndClasses(lbl)
			if lbl.Parent != nil {
				frameStr += " " + collectStylesAndClasses(lbl.Parent)
				if lbl.Parent.Parent != nil {
					frameStr += " " + attr(lbl.Parent.Parent, "class") + " " + attr(lbl.Parent.Parent, "style")
				}
			}
			setPlayerTrophySlot(p, slot, &TrophyItem{Name: cand, Color: colorFromFrame(frameStr)})
			slot++
		}
	}
}

func diagHonorClasses(doc *html.Node) string {
	if doc == nil {
		return ""
	}
	var out []string
	seen := map[string]bool{}
	walk(doc, func(n *html.Node) bool {
		if n.Type != html.ElementNode || len(out) >= 12 {
			return true
		}
		cls := strings.TrimSpace(attr(n, "class"))
		st := strings.TrimSpace(attr(n, "style"))
		low := strings.ToLower(cls + " " + st)
		if strings.Contains(low, "honor") || strings.Contains(low, "trophy") {
			entry := n.Data + "." + cls
			if st != "" {
				entry += "[style]"
			}
			if !seen[entry] {
				seen[entry] = true
				out = append(out, entry)
			}
		}
		return true
	})
	return strings.Join(out, ", ")
}

func isEquippedTrophyCard(node *html.Node) bool {
	scope := closest(node, func(n *html.Node) bool {
		return hasAnyClass(n, "box01", "trophy_list_box", "honor_list_box", "honor_get_block", "trophy_block", "collection_trophy_block") || n.Data == "form"
	})
	if scope == nil {
		scope = node
	}
	meta := strings.ToLower(collectStylesAndClasses(scope) + " " + nodeText(scope))
	return strings.Contains(meta, "is-equipped") ||
		strings.Contains(meta, "icon_set_on") ||
		strings.Contains(meta, "btn_set_on") ||
		strings.Contains(meta, "honor_set_on") ||
		strings.Contains(meta, "trophy_current") ||
		strings.Contains(meta, "honor_current") ||
		strings.Contains(meta, "main_set") ||
		strings.Contains(meta, "装备中") ||
		strings.Contains(meta, "佩戴中") ||
		strings.Contains(meta, "使用中") ||
		strings.Contains(meta, "セット中") ||
		strings.Contains(meta, "メイン設定中")
}

func hasHonorBlockBannerClass(n *html.Node) bool {
	if n == nil || n.Type != html.ElementNode {
		return false
	}
	for _, c := range strings.Fields(attr(n, "class")) {
		if c == "honor_block" {
			return true
		}
		if strings.HasPrefix(c, "honor_block_") && c != "honor_block_none" {
			return true
		}
	}
	return false
}

func nextElementSibling(n *html.Node) *html.Node {
	for cur := n; cur != nil; {
		cur = cur.NextSibling
		if cur != nil && cur.Type == html.ElementNode {
			return cur
		}
	}
	return nil
}

func parseTrophiesDoc(doc *html.Node, p *PlayerInfo, out *[]TrophyItem) PageCount {
	rep := PageCount{Kind: "trophies", Status: 200}
	isTrophyNode := func(n *html.Node) bool {
		return hasHonorBlockBannerClass(n) ||
			hasAnyClass(n, "player_honor_short", "trophy_block", "collection_trophy_block", "trophy_list_box", "honor_list_box") ||
			hasClassSubstring(n, "honor_get_block")
	}
	nodes := findAll(doc, isTrophyNode)
	pairedGetBlocks := map[*html.Node]bool{}
	hasAnyHomeHonor := p != nil && (p.Trophy != nil || p.TrophySub1 != nil || p.TrophySub2 != nil || p.EquippedTrophyImgKey != "" || p.EquippedTrophyImgKeys[0] != "" || p.EquippedTrophyImgKeys[1] != "" || p.EquippedTrophyImgKeys[2] != "")
	eqSlot := 0
	for _, node := range nodes {
		if pairedGetBlocks[node] || isBlockedNode(node) || closest(node.Parent, isTrophyNode) != nil {
			continue
		}
		var pairedGet *html.Node
		if hasHonorBlockBannerClass(node) {
			if sib := nextElementSibling(node); sib != nil && hasClassSubstring(sib, "honor_get_block") {
				pairedGet = sib
				pairedGetBlocks[sib] = true
			}
		}
		rep.Rows++
		item := parseTrophyNode(node)
		if pairedGet != nil {
			if item == nil {
				item = &TrophyItem{Color: colorFromFrame(collectStylesAndClasses(node))}
			}
			if item.ID == nil {
				item.ID = inputInt(pairedGet, "trophy", "honor", "idx", "trophyId")
			}
			if item.ImgKey == "" {
				if k, id2 := extractTrophyImgInfo(pairedGet); k != "" || id2 != nil {
					if item.ImgKey == "" {
						item.ImgKey = k
					}
					if item.ID == nil {
						item.ID = id2
					}
				}
			}
			if item.Color == "normal" && item.ImgKey != "" {
				item.Color = "image"
			}
		}
		if item != nil && (item.Name != "" || item.ID != nil || item.ImgKey != "") {
			if p != nil && (item.Name != "" || item.ID != nil) {
				matchedAny := false
				if item.ImgKey != "" {
					for sIdx := 0; sIdx < 3; sIdx++ {
						if p.EquippedTrophyImgKeys[sIdx] != "" && item.ImgKey == p.EquippedTrophyImgKeys[sIdx] {
							setPlayerTrophySlot(p, sIdx, item)
							matchedAny = true
						}
					}
					if !matchedAny && p.EquippedTrophyImgKey != "" && item.ImgKey == p.EquippedTrophyImgKey {
						setPlayerTrophySlot(p, 0, item)
						matchedAny = true
					}
				}
				equippedHere := isEquippedTrophyCard(node) || (pairedGet != nil && isEquippedTrophyCard(pairedGet))
				// Only fall back to explicit equipped markers if home page yielded no honors at all;
				// never let generic inventory cards (like "NEW COMER") overwrite home honors!
				if !matchedAny && !hasAnyHomeHonor && equippedHere && eqSlot < 3 {
					setPlayerTrophySlot(p, eqSlot, item)
					eqSlot++
				}
			}
			if item.Name != "" || item.ID != nil {
				*out = append(*out, *item)
				rep.Read++
			}
		} else {
			rep.Errors++
		}
	}
	return rep
}

func parseCollectionsDoc(doc *html.Node, kind string, dst map[string][]CollectionItem) PageCount {
	rep := PageCount{Kind: kind, Status: 200}
	forms := findAll(doc, func(n *html.Node) bool { return n.Type == html.ElementNode && n.Data == "form" })
	for _, form := range forms {
		if isBlockedNode(form) {
			continue
		}
		id := inputInt(form, "idx", "plate", "icon", "voice")
		nameNode := findFirst(form, func(n *html.Node) bool {
			return hasClassSubstring(n, "_name") || hasClassSubstring(n, "_title")
		})
		name := nodeText(nameNode)
		if name == "" {
			if img := findFirst(form, func(n *html.Node) bool {
				return n.Type == html.ElementNode && n.Data == "img" && attr(n, "alt") != ""
			}); img != nil {
				name = strings.TrimSpace(attr(img, "alt"))
			}
		}
		if id == nil && name == "" {
			continue
		}
		dst[kind] = append(dst[kind], CollectionItem{ID: id, Name: name})
		rep.Rows++
		rep.Read++
	}
	return rep
}

var penguinSlotOrder = []string{"wear", "head", "face", "skin", "item", "front", "back"}
var penguinCN6Order = []string{"face", "head", "wear", "item", "back", "front"}

func detectPenguinSlotHint(hint string) string {
	h := strings.ToLower(hint)
	switch {
	case strings.Contains(h, "avatar_title_wear") || strings.Contains(h, "/wear") || strings.Contains(h, "ウェア") || strings.Contains(h, "服装") || strings.Contains(h, "服饰") || strings.Contains(h, "衣服"):
		return "wear"
	case strings.Contains(h, "avatar_title_head") || strings.Contains(h, "/head") || strings.Contains(h, "ヘッド") || strings.Contains(h, "头饰") || strings.Contains(h, "头部"):
		return "head"
	case strings.Contains(h, "avatar_title_face") || strings.Contains(h, "facecover") || strings.Contains(h, "/face") || strings.Contains(h, "フェイス") || strings.Contains(h, "面孔") || strings.Contains(h, "脸部") || strings.Contains(h, "面部"):
		return "face"
	case strings.Contains(h, "avatar_title_skin") || strings.Contains(h, "/skin") || strings.Contains(h, "スキン") || strings.Contains(h, "鞋套") || strings.Contains(h, "肤色"):
		return "skin"
	case strings.Contains(h, "avatar_title_item") || strings.Contains(h, "/item") || strings.Contains(h, "アイテム") || strings.Contains(h, "手持") || strings.Contains(h, "道具"):
		return "item"
	case strings.Contains(h, "avatar_title_front") || strings.Contains(h, "/front") || strings.Contains(h, "フロント") || strings.Contains(h, "前面饰物") || strings.Contains(h, "前面") || strings.Contains(h, "前景"):
		return "front"
	case strings.Contains(h, "avatar_title_back") || strings.Contains(h, "/back") || strings.Contains(h, "バック") || strings.Contains(h, "背部饰物") || strings.Contains(h, "背部") || strings.Contains(h, "背景"):
		return "back"
	default:
		return ""
	}
}

func parsePenguinAvatarDoc(doc *html.Node, kind string, out **PenguinAvatar) PageCount {
	rep := PageCount{Kind: kind, Status: 200}
	if doc == nil {
		return rep
	}
	ensure := func() *PenguinAvatar {
		if *out == nil {
			*out = &PenguinAvatar{Parts: map[string]PenguinPart{}, Layers: map[string]string{}}
		}
		if (*out).Parts == nil {
			(*out).Parts = map[string]PenguinPart{}
		}
		if (*out).Layers == nil {
			(*out).Layers = map[string]string{}
		}
		return *out
	}

	blocks := findAll(doc, func(n *html.Node) bool { return hasClass(n, "avatar_parts_block") })
	for i, blk := range blocks {
		titleEl := findFirst(blk, func(n *html.Node) bool { return hasClass(n, "avatar_parts_title") })
		formEl := closest(blk, func(n *html.Node) bool { return n.Type == html.ElementNode && n.Data == "form" })
		if formEl == nil {
			formEl = findFirst(blk, func(n *html.Node) bool { return n.Type == html.ElementNode && n.Data == "form" })
		}
		hint := nodeText(titleEl) + " " + strings.Join(collectImgSrcs(titleEl), " ")
		if formEl != nil {
			hint += " " + attr(formEl, "action")
		}
		slot := detectPenguinSlotHint(hint)
		if slot == "" && len(blocks) == 6 && i < len(penguinCN6Order) {
			slot = penguinCN6Order[i]
		}
		if slot == "" && len(blocks) == 7 && i < len(penguinSlotOrder) {
			slot = penguinSlotOrder[i]
		}
		if slot == "" {
			continue
		}
		nameEl := findFirst(blk, func(n *html.Node) bool { return hasClass(n, "avatar_parts_name") })
		name := nodeText(nameEl)
		var id *int
		if formEl != nil {
			id = inputInt(formEl, "avatar", "parts", "idx")
		}
		if id == nil {
			id = inputInt(blk, "avatar", "parts", "idx")
		}
		iconURL := ""
		if imgSide := findFirst(blk, func(n *html.Node) bool { return hasClass(n, "avatar_img_side") }); imgSide != nil {
			if srcs := collectImgSrcs(imgSide); len(srcs) > 0 {
				iconURL = srcs[0]
			}
		}
		if name != "" || id != nil || iconURL != "" {
			pg := ensure()
			pg.Parts[slot] = PenguinPart{ID: id, Name: name, IconURL: iconURL}
			rep.Rows++
			rep.Read++
		}
	}

	layerDefs := [][2]string{
		{"back", "avatar_back"},
		{"skin", "avatar_skin"},
		{"wear", "avatar_wear"},
		{"face", "avatar_faceCover"},
		{"head", "avatar_head"},
		{"itemR", "avatar_item_r"},
		{"itemL", "avatar_item_l"},
		{"front", "avatar_front"},
	}
	for _, ld := range layerDefs {
		box := findFirst(doc, func(n *html.Node) bool { return hasClass(n, ld[1]) })
		if box == nil {
			continue
		}
		if srcs := collectImgSrcs(box); len(srcs) > 0 && srcs[0] != "" {
			pg := ensure()
			pg.Layers[ld[0]] = srcs[0]
		}
	}
	return rep
}

// computeBoxAvg8x8Base64 computes an 8x8 premultiplied-RGBA 4-bit quantized fingerprint
// matching DeepChuni's 823-item penguin wardrobe table for language-independent matching.
func computeBoxAvg8x8Base64(imgBytes []byte) string {
	if len(imgBytes) < 16 {
		return ""
	}
	im, _, err := image.Decode(bytes.NewReader(imgBytes))
	if err != nil || im == nil {
		return ""
	}
	b := im.Bounds()
	w, h := b.Dx(), b.Dy()
	if w <= 0 || h <= 0 {
		return ""
	}
	out := make([]byte, 128)
	for gy := 0; gy < 8; gy++ {
		y0 := b.Min.Y + (gy*h)/8
		y1 := b.Min.Y + ((gy+1)*h)/8
		if y1 <= y0 {
			y1 = y0 + 1
		}
		for gx := 0; gx < 8; gx++ {
			x0 := b.Min.X + (gx*w)/8
			x1 := b.Min.X + ((gx+1)*w)/8
			if x1 <= x0 {
				x1 = x0 + 1
			}
			var sr, sg, sb, sa, cnt uint64
			for y := y0; y < y1; y++ {
				for x := x0; x < x1; x++ {
					r16, g16, b16, a16 := im.At(x, y).RGBA()
					sr += uint64(r16 >> 8)
					sg += uint64(g16 >> 8)
					sb += uint64(b16 >> 8)
					sa += uint64(a16 >> 8)
					cnt++
				}
			}
			if cnt == 0 {
				cnt = 1
			}
			pr := byte((sr / cnt) >> 4)
			pg := byte((sg / cnt) >> 4)
			pb := byte((sb / cnt) >> 4)
			pa := byte((sa / cnt) >> 4)
			if pr > 15 {
				pr = 15
			}
			if pg > 15 {
				pg = 15
			}
			if pb > 15 {
				pb = 15
			}
			if pa > 15 {
				pa = 15
			}
			cell := gy*8 + gx
			out[cell*2] = (pr << 4) | pg
			out[cell*2+1] = (pb << 4) | pa
		}
	}
	return base64.StdEncoding.EncodeToString(out)
}

func findCSRFToken(doc *html.Node, actionContains string) string {
	if doc == nil {
		return ""
	}
	if actionContains != "" {
		form := findFirst(doc, func(n *html.Node) bool {
			return n.Type == html.ElementNode && n.Data == "form" && strings.Contains(attr(n, "action"), actionContains)
		})
		if form != nil {
			if tok := findTokenInNode(form); tok != "" {
				return tok
			}
		}
	}
	return findTokenInNode(doc)
}

func findTokenInNode(root *html.Node) string {
	inp := findFirst(root, func(n *html.Node) bool {
		if n.Type != html.ElementNode || n.Data != "input" {
			return false
		}
		nm := attr(n, "name")
		return nm == "token" || nm == "_t" || nm == "csrf"
	})
	if inp != nil {
		return strings.TrimSpace(attr(inp, "value"))
	}
	return ""
}

func findNextPageHref(doc *html.Node) string {
	if doc == nil {
		return ""
	}
	a := findFirst(doc, func(n *html.Node) bool {
		if n.Type != html.ElementNode || n.Data != "a" || attr(n, "href") == "" {
			return false
		}
		if strings.EqualFold(attr(n, "rel"), "next") {
			return true
		}
		return reNextPage.MatchString(nodeText(n))
	})
	if a != nil {
		return attr(a, "href")
	}
	return ""
}
