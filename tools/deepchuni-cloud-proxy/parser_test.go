package main

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"strconv"
	"strings"
	"testing"
	"time"
	"unicode/utf8"

	"golang.org/x/net/html"
)

func parseDoc(t *testing.T, s string) *html.Node {
	t.Helper()
	doc, err := html.Parse(strings.NewReader(s))
	if err != nil {
		t.Fatalf("parse html: %v", err)
	}
	return doc
}

func TestEquippedTrophyAllFormats(t *testing.T) {
	// 1. Standard ULTIMA trophy with inline background-image
	p1 := PlayerInfo{}
	d1 := parseDoc(t, `<div class="player_honor_short" style="background-image:url(https://chunithm.wahlap.com/mobile/img/honor_bg_ultima.png)"><div class="player_honor_text_view"><div class="player_honor_text"><span>おいでよ！高須らいむランド</span></div></div></div>`)
	parsePlayerDoc(d1, "", &p1)
	if p1.Trophy == nil || p1.Trophy.Name != "おいでよ！高須らいむランド" || p1.Trophy.Color != "ultima" {
		t.Fatalf("case 1 failed: %+v", p1.Trophy)
	}

	// 2. Image trophy with empty text & numeric image ID
	p2 := PlayerInfo{}
	d2 := parseDoc(t, `<div class="player_honor_short" style="background-image:url(https://chunithm.wahlap.com/mobile/img/honor_image_8773.png)"><div class="player_honor_text_view"><div class="player_honor_text"><span></span></div></div></div>`)
	parsePlayerDoc(d2, "", &p2)
	if p2.Trophy == nil || p2.Trophy.ID == nil || *p2.Trophy.ID != 8773 || p2.Trophy.Color != "image" {
		t.Fatalf("case 2 failed: %+v", p2.Trophy)
	}

	// 3. Image trophy with empty text & hashed filename cross-matched in /mobile/collection/trophy/
	p3 := PlayerInfo{}
	d3Home := parseDoc(t, `<div class="player_honor_short"><img src="https://chunithm.wahlap.com/mobile/img/a1b2c3d4e5f6.png"></div>`)
	parsePlayerDoc(d3Home, "", &p3)
	if p3.EquippedTrophyImgKey != "a1b2c3d4e5f6.png" {
		t.Fatalf("case 3 imgKey failed: %q", p3.EquippedTrophyImgKey)
	}
	d3List := parseDoc(t, `<div class="honor_get_block"><form><input type="hidden" name="idx" value="8773"><img src="https://chunithm.wahlap.com/mobile/img/a1b2c3d4e5f6.png"><div class="honor_get_text">Tribute of AMAZON</div></form></div>`)
	var list3 []TrophyItem
	parseTrophiesDoc(d3List, &p3, &list3)
	if p3.Trophy == nil || p3.Trophy.Name != "Tribute of AMAZON" || p3.Trophy.ID == nil || *p3.Trophy.ID != 8773 {
		t.Fatalf("case 3 cross-match failed: %+v", p3.Trophy)
	}

	// 4. Equipped badge on /mobile/collection/trophy/ when /mobile/home/ had no honor block
	p4 := PlayerInfo{}
	d4List := parseDoc(t, `<div class="box01 trophy_list_box"><form><input type="hidden" name="idx" value="5675"><div class="honor_block_platina"><div class="honor_get_text">Forever and…</div></div><div class="btn_set_on">セット中</div></form></div>`)
	var list4 []TrophyItem
	parseTrophiesDoc(d4List, &p4, &list4)
	if p4.Trophy == nil || p4.Trophy.Name != "Forever and…" || p4.Trophy.Color != "platina" {
		t.Fatalf("case 4 equipped badge failed: %+v", p4.Trophy)
	}

	// 5. Real CHUNITHM-NET 3-slot home (image trophy Slot 0 + platina Slot 1 + MASTER AJ honor_bg_master Slot 2)
	//    cross-matched against real /mobile/collection/trophy/ accordion sibling pairs (.honor_block_* + .honor_get_block)
	p5 := PlayerInfo{}
	d5Home := parseDoc(t, `
	<div class="player_honor_block">
		<div class="player_honor_short" style="background-image:url(https://chunithm.wahlap.com/mobile/img/9f8e7d6c5b4a.png)">
			<div class="player_honor_text_view"><div class="player_honor_text"><span></span></div></div>
		</div>
		<div class="player_honor_short" style="background-image:url(https://chunithm.wahlap.com/mobile/images/honor_bg_platina.png)">
			<div class="player_honor_text_view"><div class="player_honor_text"><span>七海 あおい／夢の合わさる場所で</span></div></div>
		</div>
		<div class="player_honor_short" style="background-image:url(https://chunithm.wahlap.com/mobile/images/honor_bg_master.png)">
			<div class="player_honor_text_view"><div class="player_honor_text"><span>Just You</span></div></div>
		</div>
	</div>`)
	parsePlayerDoc(d5Home, "", &p5)
	if p5.EquippedTrophyImgKeys[0] != "9f8e7d6c5b4a.png" {
		t.Fatalf("case 5 slot0 imgKey mismatch: %+v", p5.EquippedTrophyImgKeys)
	}
	if p5.TrophySub1 == nil || p5.TrophySub1.Name != "七海 あおい／夢の合わさる場所で" || p5.TrophySub1.Color != "platina" {
		t.Fatalf("case 5 slot1 mismatch: %+v", p5.TrophySub1)
	}
	if p5.TrophySub2 == nil || p5.TrophySub2.Name != "Just You" || p5.TrophySub2.Color != "platina" {
		t.Fatalf("case 5 slot2 MASTER AJ platina mismatch: %+v", p5.TrophySub2)
	}

	d5Coll := parseDoc(t, `
	<div class="honor_now" style="background-image:url(https://chunithm.wahlap.com/mobile/img/9f8e7d6c5b4a.png)"></div>
	<div class="honor_block_normal"><div class="honor_text_view"><div class="honor_text"><span>NEW COMER</span></div></div></div>
	<div class="honor_get_block"><div class="honor_get_text">デフォルト称号 セットすると、称号を付け替えられます</div><form><input type="hidden" name="idx" value="0"></form></div>
	<div class="honor_block_expert"><div class="honor_text_view"><div class="honor_text"><span>Just You</span></div></div></div>
	<div class="honor_get_block"><div class="honor_get_text">Just You/EXPERT/ALL JUSTICE達成</div><form><input type="hidden" name="idx" value="3575"></form></div>
	<div class="honor_block_master"><div class="honor_text_view"><div class="honor_text"><span>Just You</span></div></div></div>
	<div class="honor_get_block"><div class="honor_get_text">Just You/MASTER/ALL JUSTICE達成</div><form><input type="hidden" name="idx" value="3576"></form></div>
	<div class="honor_block_sp" style="background-image:url(https://chunithm.wahlap.com/mobile/img/9f8e7d6c5b4a.png)"></div>
	<div class="honor_get_block"><div class="honor_get_text">CHUNITHM AMAZONの全ての譜面でRANK SSSを達成した証です。</div><form><input type="hidden" name="idx" value="8773"></form></div>
	<div class="honor_block_phoenix_g"><div class="honor_text_view"><div class="honor_text"><span>明坂 芹菜</span></div></div></div>
	<div class="honor_get_block"><div class="honor_get_text">キャラクタークエスト 50%</div><form><input type="hidden" name="idx" value="9001"></form></div>
	<div class="honor_block_phoenix_p"><div class="honor_text_view"><div class="honor_text"><span>明坂 芹菜</span></div></div></div>
	<div class="honor_get_block"><div class="honor_get_text">キャラクタークエスト 75%</div><form><input type="hidden" name="idx" value="9002"></form></div>
	<div class="honor_block_phoenix_r"><div class="honor_text_view"><div class="honor_text"><span>明坂 芹菜</span></div></div></div>
	<div class="honor_get_block"><div class="honor_get_text">キャラクタークエスト Rank50</div><form><input type="hidden" name="idx" value="9003"></form></div>
	<div class="honor_block_maimai"><div class="honor_text_view"><div class="honor_text"><span>KOP maimai</span></div></div></div>
	<div class="honor_get_block"><div class="honor_get_text">KOP</div><form><input type="hidden" name="idx" value="9004"></form></div>
	`)
	var list5 []TrophyItem
	rep5 := parseTrophiesDoc(d5Coll, &p5, &list5)
	if rep5.Read != 8 || len(list5) != 8 {
		t.Fatalf("case 5 expected 8 trophies read, got rep=%+v len=%d", rep5, len(list5))
	}
	if p5.Trophy == nil || p5.Trophy.ID == nil || *p5.Trophy.ID != 8773 || p5.Trophy.Color != "image" {
		t.Fatalf("case 5 slot0 Tribute of AMAZON (#8773) resolution failed: %+v", p5.Trophy)
	}
	if list5[0].Name != "NEW COMER" || list5[0].ID == nil || *list5[0].ID != 0 || list5[0].Color != "normal" {
		t.Fatalf("case 5 NEW COMER polluted by explain_text: %+v", list5[0])
	}
	if list5[1].Color != "gold" || list5[2].Color != "platina" || list5[3].Color != "image" {
		t.Fatalf("case 5 AJ/image colors wrong: exp=%s mas=%s sp=%s", list5[1].Color, list5[2].Color, list5[3].Color)
	}
	if list5[4].Color != "gold" || list5[5].Color != "platina" || list5[6].Color != "rainbow" || list5[7].Color != "rainbow" {
		t.Fatalf("case 5 phoenix/maimai colors wrong: %s %s %s %s", list5[4].Color, list5[5].Color, list5[6].Color, list5[7].Color)
	}
}

func TestPenguinAvatarParser(t *testing.T) {
	htmlStr := `
	<div class="avatar_customise_group">
		<div class="avatar_wear"><img src="https://chunithm.wahlap.com/mobile/img/wear_abc.png"></div>
		<div class="avatar_head"><img src="https://chunithm.wahlap.com/mobile/img/head_def.png"></div>
	</div>
	<div class="avatar_parts_block">
		<div class="avatar_img_side"><img src="https://chunithm.wahlap.com/mobile/img/icon_wear.png"></div>
		<div class="avatar_data_side">
			<div class="avatar_parts_title"><img src="/images/avatar_title_wear.png"></div>
			<div class="avatar_parts_name">Tシャツ「CHUNITHM」</div>
		</div>
	</div>
	<div class="avatar_parts_block">
		<div class="avatar_img_side"><img src="https://chunithm.wahlap.com/mobile/img/icon_skin.png"></div>
		<div class="avatar_data_side">
			<div class="avatar_parts_title"><img src="/images/avatar_title_skin.png"></div>
			<div class="avatar_parts_name">ノーマル</div>
		</div>
	</div>`
	doc := parseDoc(t, htmlStr)
	var pg *PenguinAvatar
	rep := parsePenguinAvatarDoc(doc, "avatarCustom", &pg)
	if rep.Read != 2 || pg == nil {
		t.Fatalf("expected 2 parts read, got rep=%+v pg=%+v", rep, pg)
	}
	if pg.Parts["wear"].Name != "Tシャツ「CHUNITHM」" || pg.Parts["skin"].Name != "ノーマル" {
		t.Fatalf("unexpected parts: %+v", pg.Parts)
	}
	if pg.Layers["wear"] != "https://chunithm.wahlap.com/mobile/img/wear_abc.png" {
		t.Fatalf("unexpected layers: %+v", pg.Layers)
	}
}

func TestHomeHTMLForSite(t *testing.T) {
	raw := `<html><head><style>.a{}</style><script>var token="secret";</script></head><body><!-- c -->` +
		`<div class="player_name_in">ABC</div><div><span>显示超越之力</span><span>117266.96 (98.84%)</span></div></body></html>`
	got := homeHTMLForSite(raw)
	if strings.Contains(got, "secret") || strings.Contains(got, ".a{}") || strings.Contains(got, "<!--") {
		t.Fatalf("scripts, styles or comments kept: %q", got)
	}
	if !strings.Contains(got, "117266.96 (98.84%)") || !strings.Contains(got, "player_name_in") {
		t.Fatalf("player block lost: %q", got)
	}
	big := homeHTMLForSite(strings.Repeat("超", 200*1024))
	if len(big) > 256*1024 || !utf8.ValidString(big) {
		t.Fatalf("cap or UTF-8 broken: len=%d", len(big))
	}
}

func TestBoardFromProfileBackground(t *testing.T) {
	cases := map[string]string{"platina": "platina", "normal": "none", "rainbow": "rainbow", "gold": "gold", "silver": "silver"}
	for file, want := range cases {
		// The title background honor_bg_<color> sits next to the board and must not be read as the board.
		htmlStr := `<div class="box_playerprofile .clearfix" style="background-image:url(https://chunithm.wahlap.com/mobile/images/profile_` + file + `.png)">` +
			`<div class="player_data_right"><div class="player_honor_short" style="background-image:url(https://chunithm.wahlap.com/mobile/images/honor_bg_gold.png)"></div>` +
			`<div class="player_name"><div class="player_name_in">ABC</div></div></div></div>`
		var p PlayerInfo
		parsePlayerDoc(parseDoc(t, htmlStr), htmlStr, &p)
		if p.RatingPossession != want {
			t.Fatalf("profile_%s.png: got %q, want %q", file, p.RatingPossession, want)
		}
	}
	htmlStr := `<div class="player_data_right"><div class="player_honor_short" style="background-image:url(/images/honor_bg_platina.png)"></div><div class="player_name_in">ABC</div></div>`
	var p PlayerInfo
	parsePlayerDoc(parseDoc(t, htmlStr), htmlStr, &p)
	if p.RatingPossession != "" {
		t.Fatalf("title background read as board: %q", p.RatingPossession)
	}
}

func TestPlaylogParserDuplicates(t *testing.T) {
	htmlStr := `
<div class="frame02 w400">
  <div class="play_datalist_date">2026/12/12 15:02</div>
  <div class="play_track_block">
    <div class="play_track_text">TRACK 2</div>
    <div class="play_track_result"><img src="https://chunithm.wahlap.com/mobile/images/musiclevel_master.png"></div>
  </div>
  <div class="play_musicdata_block">
    <div class="play_musicdata_title">B.B.K.K.B.K.K.</div>
    <div class="play_musicdata_score_text">1,009,400</div>
    <div class="play_musicdata_icon"><img src="icon_clear.png"><img src="icon_alljustice.png"><img src="icon_fullchain2.png"></div>
  </div>
</div>
<div class="frame02 w400">
  <div class="play_datalist_date">2026/12/12 14:58</div>
  <div class="play_track_block">
    <div class="play_track_text">TRACK 1</div>
    <div class="play_track_result"><img src="https://chunithm.wahlap.com/mobile/images/musiclevel_master.png"></div>
  </div>
  <div class="play_musicdata_block">
    <div class="play_musicdata_title">B.B.K.K.B.K.K.</div>
    <div class="play_musicdata_score_text">1,007,600</div>
    <div class="play_musicdata_icon"><img src="icon_clear.png"><img src="icon_fullcombo.png"></div>
  </div>
</div>
<div class="frame02 w400">
  <div class="play_datalist_date">2026/12/12 14:52</div>
  <div class="play_track_block">
    <div class="play_track_text">TRACK 3</div>
    <div class="play_track_result"><img src="https://chunithm.wahlap.com/mobile/images/musiclevel_ultimate.png"></div>
  </div>
  <div class="play_musicdata_block">
    <div class="play_musicdata_title">Test Ultima</div>
    <div class="play_musicdata_score_text">1,010,000</div>
    <div class="play_musicdata_icon"><img src="icon_catastrophy.png"></div>
  </div>
</div>`
	var out []RecentItem
	rep := parsePlaylogDoc(parseDoc(t, htmlStr), &out)
	if rep.Read != 3 || rep.Errors != 0 || len(out) != 3 {
		t.Fatalf("unexpected playlog report/count: rep=%+v len=%d", rep, len(out))
	}
	if out[0].Title != "B.B.K.K.B.K.K." || out[0].Score != 1009400 || out[0].LevelIndex != 3 || out[0].FullCombo != "alljustice" || out[0].FullChain != "fullchain2" || out[0].PlayTime != "2026/12/12 15:02" {
		t.Fatalf("entry 0 mismatch: %+v", out[0])
	}
	if out[1].Title != "B.B.K.K.B.K.K." || out[1].Score != 1007600 || out[1].LevelIndex != 3 || out[1].FullCombo != "fullcombo" {
		t.Fatalf("entry 1 mismatch: %+v", out[1])
	}
	if out[2].LevelIndex != 4 || out[2].FullCombo != "alljusticecritical" || out[2].Clear != "catastrophy" {
		t.Fatalf("entry 2 mismatch: %+v", out[2])
	}
}

func TestRinBridgeSignature(t *testing.T) {
	secret := "test-bridge-secret"
	code := "12345678901234567890"
	ts := strconv.FormatInt(time.Now().UnixMilli(), 10)
	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write([]byte(ts + "." + code))
	sig := hex.EncodeToString(mac.Sum(nil))
	if !verifyRinBridgeSignature(secret, ts, sig, code) {
		t.Fatalf("expected valid signature to pass")
	}
	if verifyRinBridgeSignature(secret, ts, "deadbeef", code) {
		t.Fatalf("expected bad signature to fail")
	}
	oldTs := strconv.FormatInt(time.Now().Add(-5*time.Minute).UnixMilli(), 10)
	macOld := hmac.New(sha256.New, []byte(secret))
	macOld.Write([]byte(oldTs + "." + code))
	if verifyRinBridgeSignature(secret, oldTs, hex.EncodeToString(macOld.Sum(nil)), code) {
		t.Fatalf("expected expired timestamp to fail")
	}
}

func TestEquippedThreeTrophies(t *testing.T) {
	// Realistic CHUNITHM-NET DOM: outer .player_honor_box wrapping 3 .player_honor_short plates,
	// with slot 0 being a hashed image-only honor resolved from /mobile/collection/trophy/ (and NOT overwritten by NEW COMER!)
	homeDoc := parseDoc(t, `<div class="player_data_right"><div class="player_honor_box">
		<div class="player_honor_short" style="background-image:url(https://chunithm.wahlap.com/mobile/img/tribute_amazon_hash.png)"><div class="player_honor_text_view"><div class="player_honor_text"><span></span></div></div></div>
		<div class="player_honor_short" style="background-image:url(https://chunithm.wahlap.com/mobile/img/honor_bg_platina.png)"><div class="player_honor_text_view"><div class="player_honor_text"><span>七海 あおい／夢の合わさる場所で</span></div></div></div>
		<div class="player_honor_short" style="background-image:url(https://chunithm.wahlap.com/mobile/img/honor_bg_gold.png)"><div class="player_honor_text_view"><div class="player_honor_text"><span>Just You</span></div></div></div>
	</div></div>`)
	collDoc := parseDoc(t, `<div>
		<div class="player_honor_short" style="background-image:url(/mobile/img/honor_bg_normal.png)"><div class="player_honor_text"><span>NEW COMER</span></div></div>
		<div class="honor_block" style="background-image:url(https://chunithm.wahlap.com/mobile/img/tribute_amazon_hash.png)"><div class="honor_text">TRIBUTE of AMAZON</div></div>
	</div>`)
	var p PlayerInfo
	extractEquippedTrophyFromDoc(homeDoc, &p)
	var list []TrophyItem
	parseTrophiesDoc(collDoc, &p, &list)
	if p.Trophy == nil || p.Trophy.Name != "TRIBUTE of AMAZON" {
		t.Fatalf("slot 0 mismatch (must resolve image honor, not NEW COMER): %+v", p.Trophy)
	}
	if p.TrophySub1 == nil || p.TrophySub1.Name != "七海 あおい／夢の合わさる場所で" || p.TrophySub1.Color != "platina" {
		t.Fatalf("slot 1 mismatch: %+v", p.TrophySub1)
	}
	if p.TrophySub2 == nil || p.TrophySub2.Name != "Just You" || p.TrophySub2.Color != "gold" {
		t.Fatalf("slot 2 mismatch: %+v", p.TrophySub2)
	}
}
