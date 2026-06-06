package romorganizer

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
)

const deepSeekURL = "https://api.deepseek.com/v1/chat/completions"
const deepSeekModel = "deepseek-chat"

// aiConsoleInfer usa a API DeepSeek para inferir o console de um arquivo ROM
// a partir do nome do arquivo. Usado apenas para extensões ambíguas (.iso, .bin).
// Retorna o nome do console inferido, ou string vazia em caso de falha/incerteza.
func aiConsoleInfer(ctx context.Context, apiKey, fileName string) string {
	if apiKey == "" {
		return ""
	}

	prompt := fmt.Sprintf(`Você é um especialista em videogames retro.
Dado o nome de um arquivo ROM abaixo, identifique para qual console de videogame ele pertence.
Responda APENAS com o nome do console (ex: "PlayStation", "Sega Saturn", "PC Engine") ou "Desconhecido" se não souber.
Não adicione explicações, pontuação extra ou frases adicionais.

Nome do arquivo: %s`, fileName)

	payload := map[string]any{
		"model":      deepSeekModel,
		"max_tokens": 32,
		"messages":   []map[string]any{{"role": "user", "content": prompt}},
	}

	body, err := json.Marshal(payload)
	if err != nil {
		return ""
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, deepSeekURL, bytes.NewReader(body))
	if err != nil {
		return ""
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+apiKey)

	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		return ""
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return ""
	}

	respBody, err := io.ReadAll(resp.Body)
	if err != nil {
		return ""
	}

	var response struct {
		Choices []struct {
			Message struct {
				Content string `json:"content"`
			} `json:"message"`
		} `json:"choices"`
	}

	if err := json.Unmarshal(respBody, &response); err != nil || len(response.Choices) == 0 {
		return ""
	}

	result := strings.TrimSpace(response.Choices[0].Message.Content)
	if strings.EqualFold(result, "desconhecido") || result == "" {
		return ""
	}
	return result
}
